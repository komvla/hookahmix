# Testing Mix Creation and Load Functionality

## Test Plan

### Test 1: Create a New Mix via Master Dashboard
1. Navigate to `/masterdashboard`
2. Enter password: `dostupkjoycasino777`
3. Fill in the form with test data:
   - Title: "Тестовый Микс"
   - Strength: 7
   - Description: "Это тестовый микс для проверки функциональности"
   - Creator: Select any creator
   - Tobaccos: Add 2-3 tobaccos with percentages
   - Tags: Select 2-3 tags
   - Categories: Select 1-2 categories
4. Click "Создать микс"
5. Verify redirect to homepage

### Test 2: Verify Real-Time Update on Homepage
1. Keep homepage open in one tab
2. Open `/masterdashboard` in another tab
3. Create a new mix
4. Switch back to homepage tab
5. Expected results:
   - Toast notification appears: "Новый микс добавлен!"
   - New mix appears at the top of the list (sorted by "New")
   - No manual refresh needed

### Test 3: Verify Database Persistence
1. Refresh the homepage
2. Verify the newly created mix is still there
3. Check that all details are correct (title, strength, description, tobaccos, tags, categories)

### Test 4: Test Filtering
1. Click on a tag that the new mix has
2. Verify the new mix appears in filtered results
3. Click on a category that the new mix has
4. Verify the new mix appears in filtered results

### Test 5: Test Sorting
1. Change sort to "New" - new mix should be at top
2. Change sort to "Most Liked" - new mix should be at bottom (0 likes)

## Current Status: Ready for Testing

All functionality has been implemented and the build is successful.
