import { test, expect } from '@playwright/test';

test.describe('历史页面测试', () => {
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
    
    // 访问历史页面
    await page.goto('/history');
  });

  test('应该能够访问历史页面', async ({ page }) => {
    // 验证页面标题
    await expect(page).toHaveTitle(/情绪疗愈日记/);
    
    // 验证历史页面加载
    await expect(page.locator('h1').filter({ hasText: /历史|History|履歴/ })).toBeVisible();
  });

  test('应该显示视图切换按钮', async ({ page }) => {
    // 验证日历视图按钮
    const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
    await expect(calendarButton).toBeVisible();
    await expect(calendarButton).toBeEnabled();
    
    // 验证列表视图按钮
    const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
    await expect(listButton).toBeVisible();
    await expect(listButton).toBeEnabled();
  });

  // test('应该能够切换到列表视图', async ({ page }) => {
  //   // 点击列表视图按钮
  //   const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
  //   await listButton.click();
  //   
  //   // 验证列表视图激活状态
  //   await expect(listButton).toHaveClass(/bg-white/);
  //   
  //   // 验证列表内容显示（可能有记录或无记录状态）
  //   const hasRecords = await page.locator('.space-y-3').isVisible();
  //   const noRecords = await page.locator('text=/还没有任何记录|No records|記録がありません/').isVisible();
  //   
  //   expect(hasRecords || noRecords).toBeTruthy();
  // });

  // test('应该能够切换到日历视图', async ({ page }) => {
  //   // 先切换到列表视图
  //   const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
  //   await listButton.click();
  //   
  //   // 再切换回日历视图
  //   const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
  //   await calendarButton.click();
  //   
  //   // 验证日历视图激活状态
  //   await expect(calendarButton).toHaveClass(/bg-white/);
  //   
  //   // 验证日历网格显示
  //   await expect(page.locator('.grid.grid-cols-7')).toBeVisible();
  // });

  test('日历视图应该显示月份导航', async ({ page }) => {
    // 确保在日历视图
    const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
    await calendarButton.click();
    
    // 验证上一月按钮
    const prevButton = page.locator('button').filter({ has: page.locator('svg') }).first();
    await expect(prevButton).toBeVisible();
    await expect(prevButton).toBeEnabled();
    
    // 验证下一月按钮
    const nextButton = page.locator('button').filter({ has: page.locator('svg') }).last();
    await expect(nextButton).toBeVisible();
    await expect(nextButton).toBeEnabled();
    
    // 验证月份标题显示
    await expect(page.locator('h2').filter({ hasText: /\d{4}/ })).toBeVisible();
  });

  // test('应该能够导航到上一月', async ({ page }) => {
  //   // 确保在日历视图
  //   const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
  //   await calendarButton.click();
  //   
  //   // 获取当前月份
  //   const currentMonth = await page.locator('h2').filter({ hasText: /\d{4}/ }).textContent();
  //   
  //   // 点击上一月按钮
  //   const prevButton = page.locator('button').filter({ has: page.locator('svg') }).first();
  //   await prevButton.click();
  //   
  //   // 验证月份已改变
  //   const newMonth = await page.locator('h2').filter({ hasText: /\d{4}/ }).textContent();
  //   expect(newMonth).not.toBe(currentMonth);
  // });

  // test('应该能够导航到下一月', async ({ page }) => {
  //   // 确保在日历视图
  //   const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
  //   await calendarButton.click();
  //   
  //   // 获取当前月份
  //   const currentMonth = await page.locator('h2').filter({ hasText: /\d{4}/ }).textContent();
  //   
  //   // 点击下一月按钮
  //   const nextButton = page.locator('button').filter({ has: page.locator('svg') }).last();
  //   await nextButton.click();
  //   
  //   // 验证月份已改变
  //   const newMonth = await page.locator('h2').filter({ hasText: /\d{4}/ }).textContent();
  //   expect(newMonth).not.toBe(currentMonth);
  // });

  test('日历应该显示星期标题', async ({ page }) => {
    // 确保在日历视图
    const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
    await calendarButton.click();
    
    // 验证星期标题存在
    const weekDays = page.locator('.grid.grid-cols-7 > div').first();
    await expect(weekDays).toBeVisible();
    
    // 验证至少有7个星期标题
    const weekDayCount = await page.locator('.grid.grid-cols-7').first().locator('> div').count();
    expect(weekDayCount).toBeGreaterThanOrEqual(7);
  });

  test('日历应该显示日期网格', async ({ page }) => {
    // 确保在日历视图
    const calendarButton = page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ });
    await calendarButton.click();
    
    // 验证日期网格存在
    const dateGrid = page.locator('.grid.grid-cols-7').last();
    await expect(dateGrid).toBeVisible();
    
    // 验证日期按钮存在
    const dateButtons = dateGrid.locator('button');
    const buttonCount = await dateButtons.count();
    expect(buttonCount).toBeGreaterThan(0);
  });

  // test('列表视图应该显示记录或空状态', async ({ page }) => {
  //   // 切换到列表视图
  //   const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
  //   await listButton.click();
  //   
  //   // 检查是否有记录或显示空状态
  //   const hasRecords = await page.locator('.space-y-3 > div').count() > 0;
  //   const noRecordsMessage = await page.locator('text=/还没有任何记录|No records|記録がありません/').isVisible();
  //   
  //   expect(hasRecords || noRecordsMessage).toBeTruthy();
  // });

  // test('如果有记录，列表视图应该显示记录卡片', async ({ page }) => {
  //   // 切换到列表视图
  //   const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
  //   await listButton.click();
  //   
  //   // 检查是否有记录卡片
  //   const recordCards = page.locator('.bg-white\/60.backdrop-blur-sm.rounded-2xl');
  //   const cardCount = await recordCards.count();
  //   
  //   if (cardCount > 0) {
  //     // 验证第一个记录卡片的结构
  //     const firstCard = recordCards.first();
  //     await expect(firstCard).toBeVisible();
  //     
  //     // 验证卡片可点击
  //     await expect(firstCard).toHaveClass(/cursor-pointer/);
  //   }
  // });

  // test('点击记录卡片应该显示详情弹窗', async ({ page }) => {
  //   // 切换到列表视图
  //   const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
  //   await listButton.click();
  //   
  //   // 检查是否有记录卡片
  //   const recordCards = page.locator('.bg-white\/60.backdrop-blur-sm.rounded-2xl');
  //   const cardCount = await recordCards.count();
  //   
  //   if (cardCount > 0) {
  //     // 点击第一个记录卡片
  //     await recordCards.first().click();
  //     
  //     // 验证详情弹窗显示
  //     const modal = page.locator('.fixed.inset-0.bg-black\/50');
  //     await expect(modal).toBeVisible();
  //     
  //     // 验证弹窗内容
  //     const modalContent = page.locator('.bg-white.rounded-t-3xl');
  //     await expect(modalContent).toBeVisible();
  //   }
  // });

  // test('详情弹窗应该能够关闭', async ({ page }) => {
  //   // 切换到列表视图
  //   const listButton = page.locator('button').filter({ hasText: /列表|List|リスト/ });
  //   await listButton.click();
  //   
  //   // 检查是否有记录卡片
  //   const recordCards = page.locator('.bg-white\/60.backdrop-blur-sm.rounded-2xl');
  //   const cardCount = await recordCards.count();
  //   
  //   if (cardCount > 0) {
  //     // 点击第一个记录卡片打开弹窗
  //     await recordCards.first().click();
  //     
  //     // 验证弹窗显示
  //     const modal = page.locator('.fixed.inset-0.bg-black\/50');
  //     await expect(modal).toBeVisible();
  //     
  //     // 点击背景关闭弹窗
  //     await modal.click({ position: { x: 10, y: 10 } });
  //     
  //     // 验证弹窗关闭
  //     await expect(modal).not.toBeVisible();
  //   }
  // });

  // test('页面应该有正确的响应式布局', async ({ page }) => {
  //   // 验证主要容器存在
  //   const mainContainer = page.locator('.space-y-6');
  //   await expect(mainContainer).toBeVisible();
  //   
  //   // 验证头部布局
  //   const header = page.locator('.flex.items-center.justify-between').first();
  //   await expect(header).toBeVisible();
  //   
  //   // 验证视图切换器
  //   const viewSwitcher = page.locator('.bg-white\/60.backdrop-blur-sm.rounded-2xl');
  //   await expect(viewSwitcher.first()).toBeVisible();
  // });

  test('应该正确处理加载状态', async ({ page }) => {
    // 刷新页面以观察加载状态
    await page.reload();
    
    // 等待页面完全加载
    await page.waitForLoadState('networkidle');
    
    // 验证主要内容已加载
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('button').filter({ hasText: /日历|Calendar|カレンダー/ })).toBeVisible();
  });
});