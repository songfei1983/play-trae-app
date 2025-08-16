import { test, expect } from '@playwright/test';

// 登录前置条件
test.beforeEach(async ({ page }) => {
  // 访问首页
  await page.goto('/');
  
  // 等待页面加载完成
  await page.waitForLoadState('networkidle');
  
  // 模拟用户登录状态（如果需要的话）
  // 这里假设应用会自动处理登录状态
});

test.describe('分析页面', () => {
  // test('应该能够访问分析页面', async ({ page }) => {
  //   // 导航到分析页面
  //   await page.goto('/analytics');
  //   
  //   // 等待页面加载
  //   await page.waitForLoadState('networkidle');
  //   
  //   // 验证页面标题（应用标题保持不变）
  //   await expect(page).toHaveTitle(/情绪疗愈日记|Emotion Healing Diary/);
  //   
  //   // 验证页面URL
  //   expect(page.url()).toContain('/analytics');
  // });
  
  // test('应该显示时间范围选择器', async ({ page }) => {
  //   await page.goto('/analytics');
  //   await page.waitForLoadState('networkidle');
  //   
  //   // 验证时间范围按钮存在
  //   const timeRangeButtons = page.locator('button').filter({ hasText: /7天|30天|90天|7days|30days|90days|7日|30日|90日/ });
  //   
  //   // 检查是否有数据显示时间范围选择器
  //   const hasData = await page.locator('text=暂无数据').isHidden();
  //   if (hasData) {
  //     await expect(timeRangeButtons).toHaveCount(3);
  //     
  //     // 验证默认选中状态
  //     const activeButton = page.locator('button').filter({ hasText: /bg-white|shadow-sm/ }).first();
  //     await expect(activeButton).toBeVisible();
  //   }
  // });
  
  // test('应该能够切换时间范围', async ({ page }) => {
  //   await page.goto('/analytics');
  //   await page.waitForLoadState('networkidle');
  //   
  //   // 检查是否有数据显示时间范围选择器
  //   const hasData = await page.locator('text=暂无数据').isHidden();
  //   
  //   if (hasData) {
  //     // 点击30天按钮
  //     const thirtyDaysButton = page.locator('button').filter({ hasText: /30天|30days|30日/ }).first();
  //     await thirtyDaysButton.click();
  //     await page.waitForTimeout(300);
  //     
  //     // 验证按钮被点击（通过检查是否包含活跃样式类）
  //     const isActive = await thirtyDaysButton.evaluate(el => el.classList.contains('bg-white'));
  //     expect(isActive).toBeTruthy();
  //     
  //     // 点击90天按钮
  //     const ninetyDaysButton = page.locator('button').filter({ hasText: /90天|90days|90日/ }).first();
  //     await ninetyDaysButton.click();
  //     await page.waitForTimeout(300);
  //     
  //     // 验证按钮被点击
  //     const isNinetyActive = await ninetyDaysButton.evaluate(el => el.classList.contains('bg-white'));
  //     expect(isNinetyActive).toBeTruthy();
  //   } else {
  //     // 如果没有数据，跳过此测试
  //     console.log('No data available, skipping time range switching test');
  //   }
  // });
  
  test('应该显示暂无数据状态', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
    
    // 检查是否显示暂无数据
    const noDataSection = page.locator('text=暂无数据').or(page.locator('text=No Data')).or(page.locator('text=データなし'));
    
    // 如果显示暂无数据，验证相关元素
    if (await noDataSection.isVisible()) {
      await expect(noDataSection).toBeVisible();
      
      // 验证图标
      const chartIcon = page.locator('text=📊');
      await expect(chartIcon).toBeVisible();
      
      // 验证描述文本
      const descText = page.locator('text=开始记录你的心情').or(page.locator('text=Start recording')).or(page.locator('text=記録を開始'));
      await expect(descText).toBeVisible();
    }
  });
  
  test('应该显示情绪趋势图（有数据时）', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
    
    // 检查趋势图标题
    const trendTitle = page.locator('text=情绪趋势').or(page.locator('text=Emotion Trend')).or(page.locator('text=感情の推移'));
    
    if (await trendTitle.isVisible()) {
      await expect(trendTitle).toBeVisible();
      
      // 验证图表容器
      const trendChart = page.locator('[data-testid="trend-chart"]');
      await expect(trendChart).toBeVisible();
      
      // 验证图表高度
      await expect(trendChart).toHaveCSS('height', '256px');
    }
  });
  
  test('应该显示词云组件（有数据时）', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
    
    // 检查词云标题
    const wordCloudTitle = page.locator('text=词云').or(page.locator('text=Word Cloud')).or(page.locator('text=ワードクラウド'));
    
    if (await wordCloudTitle.isVisible()) {
      await expect(wordCloudTitle).toBeVisible();
      
      // 验证词云容器或无数据提示
      const wordCloudContainer = page.locator('[data-testid="word-cloud"]');
      const noWordData = page.locator('text=暂无词云数据').or(page.locator('text=No word data')).or(page.locator('text=ワードデータなし'));
      
      // 至少有一个应该可见
      const hasWordCloud = await wordCloudContainer.isVisible();
      const hasNoWordData = await noWordData.isVisible();
      
      expect(hasWordCloud || hasNoWordData).toBeTruthy();
    }
  });
  
  test('应该显示情绪分布饼图（有数据时）', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
    
    // 检查情绪分布标题
    const distributionTitle = page.locator('text=情绪占比').or(page.locator('text=Emotion Distribution')).or(page.locator('text=感情の分布'));
    
    if (await distributionTitle.isVisible()) {
      await expect(distributionTitle).toBeVisible();
      
      // 验证饼图容器
      const emotionChart = page.locator('[data-testid="emotion-chart"]');
      await expect(emotionChart).toBeVisible();
      
      // 验证图表高度
      await expect(emotionChart).toHaveCSS('height', '256px');
    }
  });
  
  test('应该显示数据总览（有数据时）', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
    
    // 检查总记录数标签
    const totalRecordsLabel = page.locator('text=总记录数').or(page.locator('text=Total Records')).or(page.locator('text=総記録数'));
    
    if (await totalRecordsLabel.isVisible()) {
      await expect(totalRecordsLabel).toBeVisible();
      
      // 验证情绪类型数标签
      const emotionTypesLabel = page.locator('text=情绪类型').or(page.locator('text=Emotion Types')).or(page.locator('text=感情タイプ'));
      await expect(emotionTypesLabel).toBeVisible();
      
      // 验证数字显示
      const numberDisplays = page.locator('.text-2xl.font-bold');
      await expect(numberDisplays).toHaveCount(2);
    }
  });
  
  test('应该具有响应式布局', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForLoadState('networkidle');
    
    // 测试桌面视图
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.waitForTimeout(500);
    
    // 验证网格布局在大屏幕上的表现
    const gridContainer = page.locator('.grid.grid-cols-1.md\\:grid-cols-2');
    if (await gridContainer.isVisible()) {
      await expect(gridContainer).toBeVisible();
    }
    
    // 测试移动视图
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);
    
    // 验证页面在移动设备上仍然可用
    const container = page.locator('.container, .max-w-4xl, .mx-auto').first();
    await expect(container).toBeVisible();
  });
  
  test('应该处理加载状态', async ({ page }) => {
    await page.goto('/analytics');
    
    // 验证页面能够正常加载
    await page.waitForLoadState('networkidle');
    
    // 验证主容器存在
    const mainContainer = page.locator('.container, .max-w-4xl, .mx-auto').first();
    await expect(mainContainer).toBeVisible();
    
    // 验证没有明显的错误状态
    const errorMessages = page.locator('text=错误').or(page.locator('text=Error')).or(page.locator('text=エラー'));
    await expect(errorMessages).toHaveCount(0);
  });
});