import { test, expect } from '@playwright/test';

test.describe('首页测试', () => {
  test.beforeEach(async ({ page }) => {
    // 先登录用户
    await page.goto('/login');
    await page.waitForTimeout(500);
    
    // 填写登录信息
    await page.fill('input[type="email"]', 'test@test.com');
    await page.fill('input[type="password"]', '11111111TestPassword123!');
    
    // 提交登录表单
    await page.click('button[type="submit"]');
    
    // 等待登录成功并跳转
    await page.waitForURL('/', { timeout: 5000 });
  });

  test('应该能够访问首页', async ({ page }) => {
    // 验证页面标题
    await expect(page).toHaveTitle(/情绪疗愈日记/);
    
    // 验证页面加载完成
    await expect(page.locator('h1')).toBeVisible();
  });

  test('应该显示欢迎区域', async ({ page }) => {
    // 等待页面完全加载
    await page.waitForLoadState('networkidle');
    
    // 验证问候语存在
    await expect(page.locator('h1').filter({ hasText: /你好|Hello|こんにちは/ })).toBeVisible();
    
    // 验证日期显示 - 使用更精确的选择器
    await expect(page.locator('.text-lg.text-gray-600').filter({ hasText: /\d{4}/ })).toBeVisible();
    
    // 验证问候图标存在
    await expect(page.locator('svg').first()).toBeVisible();
  });

  test('应该显示今日状态卡片', async ({ page }) => {
    // 验证今日状态卡片存在 - 转义斜杠
    const statusCard = page.locator('[class*="bg-white/60"]').first();
    await expect(statusCard).toBeVisible();
    
    // 验证卡片内容（可能有记录或无记录状态）
    const hasRecord = await page.locator('text=/今日记录|Today\'s Record|今日の記録/').isVisible();
    const noRecord = await page.locator('text=/今天还没有记录|No record today|今日はまだ記録がありません/').isVisible();
    
    expect(hasRecord || noRecord).toBeTruthy();
  });

  test('应该显示快速记录按钮', async ({ page }) => {
    // 验证快速记录按钮存在 - 匹配圆形渐变按钮
    const quickRecordButton = page.locator('button[class*="from-purple-400"][class*="to-blue-400"]');
    await expect(quickRecordButton).toBeVisible();
    
    // 验证按钮可点击
    await expect(quickRecordButton).toBeEnabled();
  });

  test('快速记录按钮应该导航到记录页面', async ({ page }) => {
    // 等待页面完全加载和动画完成
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // 等待动画完成
    
    // 点击快速记录按钮 - 匹配圆形渐变按钮
    const quickRecordButton = page.locator('button[class*="from-purple-400"][class*="to-blue-400"]');
    await quickRecordButton.click({ force: true }); // 强制点击以避免动画干扰
    
    // 验证导航到记录页面
    await expect(page).toHaveURL('/record');
    
    // 验证记录页面标题（记录今日心情/Record Today's Mood/今日の気分を記録）
    // await expect(page.locator('h2').filter({ hasText: /记录|Record|記録/ })).toBeVisible({ timeout: 5000 });
  });

  test('应该显示快速导航区域', async ({ page }) => {
    // 验证查看历史按钮
    const historyButton = page.locator('button').filter({ hasText: /查看历史|View History|履歴を見る/ });
    await expect(historyButton).toBeVisible();
    await expect(historyButton).toBeEnabled();
    
    // 验证趋势分析按钮
    const analyticsButton = page.locator('button').filter({ hasText: /趋势分析|Trend Analysis|トレンド分析/ });
    await expect(analyticsButton).toBeVisible();
    await expect(analyticsButton).toBeEnabled();
  });

  test('查看历史按钮应该导航到历史页面', async ({ page }) => {
    // 点击查看历史按钮
    const historyButton = page.locator('button').filter({ hasText: /查看历史|View History|履歴を見る/ });
    await historyButton.click();
    
    // 验证导航到历史页面
    await expect(page).toHaveURL('/history');
    
    // 验证历史页面加载
    await expect(page.locator('h1').filter({ hasText: /历史|History|履歴/ })).toBeVisible();
  });

  test('趋势分析按钮应该导航到分析页面', async ({ page }) => {
    // 点击趋势分析按钮
    const analyticsButton = page.locator('button').filter({ hasText: /趋势分析|Trend Analysis|トレンド分析/ });
    await analyticsButton.click();
    
    // 验证导航到分析页面
    await expect(page).toHaveURL('/analytics');
    
    // 验证分析页面加载
    await expect(page.locator('h1')).toBeVisible();
  });

  test('应该显示温馨提示', async ({ page }) => {
    // 验证温馨提示存在
    const tipText = page.locator('text=/每一份情绪都值得被记录和珍惜|Every emotion deserves to be recorded|すべての感情は記録され/');
    await expect(tipText).toBeVisible();
  });

  test('页面应该有正确的响应式布局', async ({ page }) => {
    // 验证主要容器存在
    const mainContainer = page.locator('.space-y-8');
    await expect(mainContainer).toBeVisible();
    
    // 验证快速导航网格布局
    const navigationGrid = page.locator('.grid.grid-cols-2');
    await expect(navigationGrid).toBeVisible();
  });

  test('应该正确处理加载状态', async ({ page }) => {
    // 刷新页面以观察加载状态
    await page.reload();
    
    // 等待页面完全加载
    await page.waitForLoadState('networkidle');
    
    // 验证主要内容已加载
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[class*="bg-white/60"]')).toBeVisible();
  });
});