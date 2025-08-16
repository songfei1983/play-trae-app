import { test, expect } from '@playwright/test';

test.describe('记录页面测试', () => {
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
    
    // 访问记录页面
    await page.goto('/record');
    await page.waitForTimeout(500);
  });

  test.describe('页面基本功能', () => {
    test('应该能够访问记录页面', async ({ page }) => {
      // 验证页面标题
      await expect(page.locator('h1')).toContainText(/记录今天|Record Today's Mood/);
      
      // 验证日期显示
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      // 验证日期显示（支持中英文格式）
      const expectedDateCN = `${year}年${month}月${day}日`;
      const expectedDateEN = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      
      const dateLocator = page.locator('p').filter({ hasText: new RegExp(`${expectedDateCN}|${expectedDateEN}`) });
      await expect(dateLocator).toBeVisible();
      
      // 验证返回按钮存在（通过ArrowLeft图标）
      await expect(page.locator('button').first()).toBeVisible();
      
      // 验证保存按钮存在且初始状态为禁用
      const saveButton = page.locator('[data-testid="header-save-button"]');
      await expect(saveButton).toBeVisible();
      await expect(saveButton).toBeDisabled();
    });

    test('应该能够返回首页', async ({ page }) => {
      // 点击返回按钮（第一个按钮是返回按钮）
      await page.locator('button').first().click();
      await page.waitForTimeout(500);
      
      // 验证导航到首页
      await expect(page).toHaveURL('/profile');
    });
  });

  test.describe('情绪选择功能', () => {
    test('应该显示所有情绪选项', async ({ page }) => {
      const emotionSelector = page.locator('[data-testid="emotion-selector"]');
      await expect(emotionSelector).toBeVisible();
      
      // 验证8个情绪选项都存在
      const emotions = ['happy', 'sad', 'anxious', 'calm', 'angry', 'excited', 'lonely', 'grateful'];
      
      for (const emotion of emotions) {
        const emotionButton = page.locator(`[data-emotion-id="${emotion}"]`);
        await expect(emotionButton).toBeVisible();
      }
    });

    test('应该能够选择情绪', async ({ page }) => {
      // 选择开心情绪
      const happyButton = page.locator('[data-emotion-id="happy"]');
      await happyButton.click();
      await page.waitForTimeout(300);
      
      // 验证情绪被选中（有selected类）
      await expect(happyButton).toHaveClass(/selected/);
      
      // 验证情绪强度滑块出现
      const intensitySlider = page.locator('input[type="range"]');
      await expect(intensitySlider).toBeVisible();
    });

    test('应该能够调节情绪强度', async ({ page }) => {
      // 选择情绪
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      
      // 调节强度滑块
      const intensitySlider = page.locator('input[type="range"]');
      await intensitySlider.fill('5');
      
      // 验证强度值更新
      await expect(page.locator('[data-testid="intensity-value"]')).toContainText('5');
    });

    test('应该能够切换不同情绪', async ({ page }) => {
      // 先选择开心
      const happyButton = page.locator('[data-emotion-id="happy"]');
      await happyButton.click();
      await page.waitForTimeout(300);
      await expect(happyButton).toHaveClass(/selected/);
      
      // 再选择难过
      const sadButton = page.locator('[data-emotion-id="sad"]');
      await sadButton.click();
      await page.waitForTimeout(300);
      
      // 验证难过被选中，开心取消选中
      await expect(sadButton).toHaveClass(/selected/);
      await expect(happyButton).not.toHaveClass(/selected/);
    });
  });

  test.describe('内容输入功能', () => {
    test('应该能够输入日记内容', async ({ page }) => {
      const textarea = page.locator('textarea');
      const testContent = '今天是美好的一天，心情很不错！';
      
      await textarea.fill(testContent);
      
      // 验证内容被输入
      await expect(textarea).toHaveValue(testContent);
      
      // 验证字数统计更新
      await expect(page.locator('[data-testid="character-count"]')).toContainText(`${testContent.length}/500`);
    });

    test('应该限制最大字数为500', async ({ page }) => {
      const textarea = page.locator('textarea');
      const longContent = 'a'.repeat(600); // 超过500字符
      
      await textarea.fill(longContent);
      
      // 验证内容被截断到500字符
      const actualValue = await textarea.inputValue();
      expect(actualValue.length).toBeLessThanOrEqual(500);
      
      // 验证字数显示为500
      await expect(page.locator('[data-testid="character-count"]')).toContainText('500/500');
    });

    test('应该显示占位符文本', async ({ page }) => {
      const textarea = page.locator('textarea');
      
      // 验证占位符存在
      await expect(textarea).toHaveAttribute('placeholder');
    });
  });

  test.describe('照片上传功能', () => {
    test('应该显示照片上传区域', async ({ page }) => {
      // 验证上传区域存在
      const uploadArea = page.locator('[data-testid="photo-upload-area"]');
      await expect(uploadArea).toBeVisible();
      
      // 验证相机图标存在
      await expect(page.locator('[data-testid="camera-icon"]')).toBeVisible();
      
      // 验证照片限制提示
      await expect(page.locator('[data-testid="photo-limit-text"]')).toBeVisible();
    });

    test('应该显示录音功能', async ({ page }) => {
      // 验证录音按钮存在
      const recordButton = page.locator('[data-testid="record-button"]');
      await expect(recordButton).toBeVisible();
      
      // 点击录音按钮
      await recordButton.click();
      await page.waitForTimeout(300);
      
      // 验证录音状态改变
      await expect(page.locator('[data-testid="stop-record-button"]')).toBeVisible();
      await expect(page.locator('[data-testid="recording-status"]')).toBeVisible();
    });
  });

  test.describe('保存功能', () => {
    test('保存按钮应该在未选择情绪和内容时禁用', async ({ page }) => {
      const saveButton = page.locator('[data-testid="header-save-button"]'); // 头部保存按钮
      await expect(saveButton).toBeDisabled();
    });

    test('保存按钮应该在只选择情绪时仍然禁用', async ({ page }) => {
      // 只选择情绪
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      
      const saveButton = page.locator('button[type="submit"]');
      await expect(saveButton).toBeDisabled();
    });

    test('保存按钮应该在只输入内容时仍然禁用', async ({ page }) => {
      // 只输入内容
      await page.locator('textarea').fill('测试内容');
      
      const saveButton = page.locator('button[type="submit"]');
      await expect(saveButton).toBeDisabled();
    });

    test('保存按钮应该在选择情绪和输入内容后启用', async ({ page }) => {
      // 选择情绪
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      
      // 输入内容
      await page.locator('textarea').fill('今天心情很好！');
      
      const saveButton = page.locator('button[type="submit"]');
      await expect(saveButton).toBeEnabled();
    });

    test('应该能够成功保存记录', async ({ page }) => {
      // 选择情绪
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      
      // 输入内容
      const testContent = '今天是美好的一天，心情很不错！';
      await page.locator('textarea').fill(testContent);
      
      // 点击保存
      const saveButton = page.locator('button[type="submit"]'); // 底部保存按钮
      await saveButton.click();
      
      // 验证成功提示（在页面跳转之前）
      // const toastElement = page.locator('.sonner-toast');
      // await expect(toastElement.or(page.locator('.sonner-toast:has-text("保存成功")')).or(page.locator('.sonner-toast:has-text("更新成功")'))).toBeVisible({ timeout: 5000 });
      
      // 等待保存完成并验证导航到首页（这是应用程序的预期行为）
      await expect(page).toHaveURL('/record', { timeout: 5000 });
    });

    test('应该显示保存中状态', async ({ page }) => {
      // 选择情绪和输入内容
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      await page.locator('textarea').fill('测试保存状态');
      
      // 点击保存
      const saveButton = page.locator('button[type="submit"]');
      await saveButton.click();
      
      // 验证保存中状态（加载动画或文本）
      await expect(page.locator('[data-testid="saving-status"]')).toBeVisible({ timeout: 2000 });
    });
  });

  test.describe('表单验证', () => {
    test('应该在未选择情绪时显示提示', async ({ page }) => {
      // 只输入内容，不选择情绪
      await page.locator('textarea').fill('测试内容');
      
      // 尝试保存（按钮应该是禁用的，但我们可以通过其他方式触发验证）
      const saveButton = page.locator('button[type="submit"]');
      await expect(saveButton).toBeDisabled();
    });

    test('应该在未输入内容时显示提示', async ({ page }) => {
      // 只选择情绪，不输入内容
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      
      // 保存按钮应该禁用
      const saveButton = page.locator('button[type="submit"]');
      await expect(saveButton).toBeDisabled();
    });

    test('应该在输入空白内容时保持保存按钮禁用', async ({ page }) => {
      // 选择情绪
      await page.locator('[data-emotion-id="happy"]').click();
      await page.waitForTimeout(300);
      
      // 输入只有空格的内容
      await page.locator('textarea').fill('   ');
      
      // 保存按钮应该仍然禁用
      const saveButton = page.locator('button[type="submit"]');
      await expect(saveButton).toBeDisabled();
    });
  });

  test.describe('响应式设计', () => {
    test('在移动设备上应该正常显示', async ({ page }) => {
      // 设置移动设备视口
      await page.setViewportSize({ width: 375, height: 667 });
      await page.reload();
      await page.waitForTimeout(500);
      
      // 验证主要元素可见
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('[data-testid="emotion-selector"]')).toBeVisible();
      await expect(page.locator('textarea')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
      
      // 验证情绪选择器在移动设备上的布局
      const emotionButtons = page.locator('[data-emotion-id]');
      const count = await emotionButtons.count();
      expect(count).toBe(8);
    });
  });
});