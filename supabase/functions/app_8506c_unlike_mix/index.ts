import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
};

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID();
  console.log(`[${requestId}] Request received:`, {
    method: req.method,
    url: req.url,
  });

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    // Get client IP
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                     req.headers.get('x-real-ip') || 
                     'unknown';
    
    console.log(`[${requestId}] Client IP:`, clientIp);

    // Hash the IP for privacy
    const encoder = new TextEncoder();
    const data = encoder.encode(clientIp);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const ipHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    console.log(`[${requestId}] IP Hash:`, ipHash);

    // Parse request body
    let body;
    try {
      body = await req.json();
    } catch (e) {
      console.error(`[${requestId}] Failed to parse body:`, e);
      return new Response(
        JSON.stringify({ success: false, message: 'Invalid request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { mix_id } = body;

    if (!mix_id) {
      console.error(`[${requestId}] Missing mix_id`);
      return new Response(
        JSON.stringify({ success: false, message: 'Missing mix_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[${requestId}] Unlike request for mix:`, mix_id);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check if like exists - FIXED: using correct table name
    const { data: existingLike, error: checkError } = await supabase
      .from('app_8506c_likes')
      .select('id')
      .eq('mix_id', mix_id)
      .eq('ip_hash', ipHash)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      console.error(`[${requestId}] Error checking like:`, checkError);
      throw checkError;
    }

    if (!existingLike) {
      console.log(`[${requestId}] Like not found`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Like not found',
          not_liked: true 
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete the like - FIXED: using correct table name
    const { error: deleteError } = await supabase
      .from('app_8506c_likes')
      .delete()
      .eq('mix_id', mix_id)
      .eq('ip_hash', ipHash);

    if (deleteError) {
      console.error(`[${requestId}] Error deleting like:`, deleteError);
      throw deleteError;
    }

    // Decrement like count - FIXED: using correct function name
    const { error: updateError } = await supabase.rpc('app_8506c_decrement_like_count', {
      mix_uuid: mix_id
    });

    if (updateError) {
      console.error(`[${requestId}] Error decrementing likes:`, updateError);
      throw updateError;
    }

    // Get updated like count
    const { data: mixData, error: mixError } = await supabase
      .from('app_8506c_mixes')
      .select('like_count')
      .eq('id', mix_id)
      .single();

    if (mixError) {
      console.error(`[${requestId}] Error fetching mix:`, mixError);
      throw mixError;
    }

    console.log(`[${requestId}] Like removed successfully. New count:`, mixData.like_count);

    return new Response(
      JSON.stringify({ 
        success: true, 
        like_count: mixData.like_count,
        message: 'Like removed successfully'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error(`[${requestId}] Error:`, error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        message: error.message || 'Internal server error' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});