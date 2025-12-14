import { createClient } from 'npm:@supabase/supabase-js@2';

// Generate unique request ID for logging
const generateRequestId = () => crypto.randomUUID();

// Hash IP address with SHA-256
async function hashIP(ip: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(ip + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Extract client IP from request headers
function getClientIP(req: Request): string | null {
  // Try various headers in order of preference
  const headers = [
    'x-forwarded-for',
    'x-real-ip',
    'cf-connecting-ip',
    'x-client-ip',
  ];
  
  for (const header of headers) {
    const value = req.headers.get(header);
    if (value) {
      // x-forwarded-for can contain multiple IPs, take the first one
      return value.split(',')[0].trim();
    }
  }
  
  return null;
}

Deno.serve(async (req: Request) => {
  const requestId = generateRequestId();
  const startTime = Date.now();
  
  console.log(JSON.stringify({
    requestId,
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    headers: {
      'user-agent': req.headers.get('user-agent'),
      'content-type': req.headers.get('content-type'),
    }
  }));

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
    });
  }

  // Only allow POST
  if (req.method !== 'POST') {
    console.error(JSON.stringify({
      requestId,
      error: 'Method not allowed',
      method: req.method,
    }));
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        }
      }
    );
  }

  try {
    // Parse request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      console.error(JSON.stringify({
        requestId,
        error: 'Invalid JSON body',
        parseError: parseError instanceof Error ? parseError.message : String(parseError),
      }));
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { 
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          }
        }
      );
    }

    const { mix_id } = body;

    if (!mix_id) {
      console.error(JSON.stringify({
        requestId,
        error: 'Missing mix_id',
        body,
      }));
      return new Response(
        JSON.stringify({ error: 'mix_id is required' }),
        { 
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          }
        }
      );
    }

    // Get client IP
    const clientIP = getClientIP(req);
    if (!clientIP) {
      console.error(JSON.stringify({
        requestId,
        error: 'Could not determine client IP',
      }));
      return new Response(
        JSON.stringify({ error: 'Could not determine client IP' }),
        { 
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          }
        }
      );
    }

    console.log(JSON.stringify({
      requestId,
      action: 'Processing like',
      mix_id,
      clientIP: clientIP.substring(0, 8) + '...', // Log partial IP for debugging
    }));

    // Hash the IP
    const salt = Deno.env.get('IP_HASH_SALT') || 'default_salt_change_in_production';
    const ipHash = await hashIP(clientIP, salt);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(JSON.stringify({
      requestId,
      action: 'Inserting like',
      mix_id,
      ipHash: ipHash.substring(0, 16) + '...', // Log partial hash
    }));

    // Try to insert the like - FIXED: using correct table name
    const { data, error } = await supabase
      .from('app_8506c_likes')
      .insert({
        mix_id,
        ip_hash: ipHash,
      })
      .select()
      .single();

    if (error) {
      // Check if it's a duplicate key error (already liked)
      if (error.code === '23505') {
        console.log(JSON.stringify({
          requestId,
          result: 'Already liked',
          mix_id,
        }));

        // Fetch the current like count to keep the client in sync
        const { data: mixData, error: mixError } = await supabase
          .from('app_8506c_mixes')
          .select('like_count')
          .eq('id', mix_id)
          .single();

        if (mixError) {
          console.error(JSON.stringify({
            requestId,
            error: 'Failed to fetch mix after duplicate like',
            dbError: mixError,
          }));
        }

        return new Response(
          JSON.stringify({
            success: true,
            already_liked: true,
            like_count: mixData?.like_count,
            message: 'You have already liked this mix'
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            }
          }
        );
      }

      // Other database errors
      console.error(JSON.stringify({
        requestId,
        error: 'Database error',
        dbError: error,
        mix_id,
      }));
      return new Response(
        JSON.stringify({ error: 'Failed to add like', details: error.message }),
        { 
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          }
        }
      );
    }

    // Increment the like counter for the mix
    const { error: incrementError } = await supabase.rpc('app_8506c_increment_like_count', {
      mix_uuid: mix_id,
    });

    if (incrementError) {
      console.error(JSON.stringify({
        requestId,
        error: 'Failed to increment like count',
        dbError: incrementError,
        mix_id,
      }));
      throw incrementError;
    }

    // Fetch updated like count
    const { data: mixData, error: mixError } = await supabase
      .from('app_8506c_mixes')
      .select('like_count')
      .eq('id', mix_id)
      .single();

    if (mixError) {
      console.error(JSON.stringify({
        requestId,
        error: 'Failed to fetch mix after like',
        dbError: mixError,
        mix_id,
      }));
      throw mixError;
    }

    const duration = Date.now() - startTime;
    console.log(JSON.stringify({
      requestId,
      result: 'Success',
      mix_id,
      like_count: mixData.like_count,
      duration_ms: duration,
    }));

    return new Response(
      JSON.stringify({
        success: true,
        already_liked: false,
        like_id: data.id,
        like_count: mixData.like_count,
        message: 'Like added successfully'
      }),
      {
        status: 201,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        }
      }
    );

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(JSON.stringify({
      requestId,
      error: 'Unexpected error',
      errorMessage: error instanceof Error ? error.message : String(error),
      errorStack: error instanceof Error ? error.stack : undefined,
      duration_ms: duration,
    }));

    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error)
      }),
      { 
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        }
      }
    );
  }
});