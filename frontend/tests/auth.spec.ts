import { test, expect } from '@playwright/test';

// 测试数据
const testUser = {
  username: 'testuser',
  email: 'test@example.com',
  password: 'password123',
  confirmPassword: 'password123'
};

const existingUser = {
  email: 'existing@example.com',
  password: 'password123'
};

test.describe('用户认证测试', () => {
  test.beforeEach(async ({ page }) => {
    // 每个测试前访问首页
    await page.goto('/');
  });

  test.describe('注册页面测试', () => {
    test('应该能够访问注册页面', async ({ page }) => {
      // 导航到注册页面
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 验证页面标题和元素
      await expect(page.locator('h1')).toContainText('Create Account');
      await expect(page.locator('input[type="text"]')).toBeVisible();
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
      await expect(page.locator('input[type="password"]').last()).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('应该能够填写注册表单', async ({ page }) => {
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 填写用户名
      await page.locator('input[type="text"]').fill(testUser.username);
      await page.waitForTimeout(100);
      
      // 填写邮箱
      await page.locator('input[type="email"]').fill(testUser.email);
      await page.waitForTimeout(100);
      
      // 填写密码
      await page.locator('input[type="password"]').first().fill(testUser.password);
      await page.waitForTimeout(100);
      
      // 填写确认密码
      await page.locator('input[type="password"]').last().fill(testUser.confirmPassword);
      await page.waitForTimeout(100);
      
      // 验证表单值
      await expect(page.locator('input[type="text"]')).toHaveValue(testUser.username);
      await expect(page.locator('input[type="email"]')).toHaveValue(testUser.email);
      await expect(page.locator('input[type="password"]').first()).toHaveValue(testUser.password);
      await expect(page.locator('input[type="password"]').last()).toHaveValue(testUser.confirmPassword);
    });

    test('应该能够切换密码可见性', async ({ page }) => {
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 填写密码
      await page.locator('input[type="password"]').first().fill('testpassword');
      await page.waitForTimeout(100);
      
      // 点击显示密码按钮（密码字段旁边的按钮）
      await page.locator('input[type="password"]').first().locator('..').locator('button').click();
      await page.waitForTimeout(100);
      
      // 验证密码字段类型变为text
      await expect(page.locator('input[type="text"]').nth(1)).toHaveValue('testpassword');
      
      // 再次点击隐藏密码
      await page.locator('input[type="text"]').nth(1).locator('..').locator('button').click();
      await page.waitForTimeout(100);
    });

    test('应该显示表单验证错误', async ({ page }) => {
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 直接提交空表单
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(100);
      
      // 验证错误消息显示
      await expect(page.locator('.text-red-600')).toHaveCount(4); // 应该有4个错误消息
    });

    test('应该验证密码不匹配', async ({ page }) => {
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 填写表单但密码不匹配
      await page.locator('input[type="text"]').fill(testUser.username);
      await page.waitForTimeout(100);
      
      await page.locator('input[type="email"]').fill(testUser.email);
      await page.waitForTimeout(100);
      
      await page.locator('input[type="password"]').first().fill('password123');
      await page.waitForTimeout(100);
      
      await page.locator('input[type="password"]').last().fill('differentpassword');
      await page.waitForTimeout(100);
      
      // 提交表单
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(100);
      
      // 验证密码不匹配错误
      await expect(page.locator('.text-red-600')).toContainText('Passwords do not match');
    });

    test('应该能够导航到登录页面', async ({ page }) => {
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 点击登录链接
      await page.locator('a[href="/login"]').click();
      await page.waitForTimeout(100);
      
      // 验证导航到登录页面
      await expect(page).toHaveURL('/login');
      await expect(page.locator('h1')).toContainText('Welcome Back');
    });
  });

  test.describe('登录页面测试', () => {
    test('应该能够访问登录页面', async ({ page }) => {
      // 导航到登录页面
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 验证页面标题和元素
      await expect(page.locator('h1')).toContainText('Welcome Back');
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('input[type="checkbox"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('应该能够填写登录表单', async ({ page }) => {
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 填写邮箱
      await page.locator('input[type="email"]').fill(existingUser.email);
      await page.waitForTimeout(100);
      
      // 填写密码
      await page.locator('input[type="password"]').fill(existingUser.password);
      await page.waitForTimeout(100);
      
      // 验证表单值
      await expect(page.locator('input[type="email"]')).toHaveValue(existingUser.email);
      await expect(page.locator('input[type="password"]')).toHaveValue(existingUser.password);
    });

    test('应该能够切换密码可见性', async ({ page }) => {
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 填写密码
      await page.locator('input[type="password"]').fill('testpassword');
      await page.waitForTimeout(100);
      
      // 点击显示密码按钮（密码字段旁边的按钮）
      await page.locator('input[type="password"]').locator('..').locator('button').click();
      await page.waitForTimeout(100);
      
      // 验证密码字段类型变为text
      await expect(page.locator('input[type="text"]')).toHaveValue('testpassword');
      
      // 再次点击隐藏密码
      await page.locator('input[type="text"]').locator('..').locator('button').click();
      await page.waitForTimeout(100);
    });

    test('应该能够切换记住我选项', async ({ page }) => {
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 点击记住我复选框
      await page.locator('input[type="checkbox"]').check();
      await page.waitForTimeout(100);
      
      // 验证复选框被选中
      await expect(page.locator('input[type="checkbox"]')).toBeChecked();
      
      // 取消选中
      await page.locator('input[type="checkbox"]').uncheck();
      await page.waitForTimeout(100);
      
      // 验证复选框未被选中
      await expect(page.locator('input[type="checkbox"]')).not.toBeChecked();
    });

    test('应该显示表单验证错误', async ({ page }) => {
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 直接提交空表单
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(100);
      
      // 验证错误消息显示
      await expect(page.locator('.text-red-600')).toHaveCount(2); // 应该有2个错误消息
    });

    test('应该验证无效邮箱格式', async ({ page }) => {
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 填写无效邮箱和有效密码
      await page.locator('input[type="email"]').fill('invalid-email');
      await page.waitForTimeout(100);
      await page.locator('input[type="password"]').fill('password123');
      await page.waitForTimeout(100);
      
      // 禁用HTML5验证并提交表单
      await page.evaluate(() => {
        const form = document.querySelector('form');
        if (form) {
          form.noValidate = true;
        }
      });
      
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(500);
      
      // 验证邮箱输入框有错误样式（红色边框）
      const emailInput = page.locator('input[type="email"]');
      await expect(emailInput).toHaveClass(/border-red-500/);
      
      // 验证邮箱错误消息显示
      const emailErrorMessage = page.locator('p.text-red-600').filter({ hasText: /邮箱格式不正确|Invalid email format/i });
      await expect(emailErrorMessage).toBeVisible({ timeout: 5000 });
    });

    test('应该能够导航到注册页面', async ({ page }) => {
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 点击注册链接
      await page.locator('a[href="/register"]').click();
      await page.waitForTimeout(100);
      
      // 验证导航到注册页面
      await expect(page).toHaveURL('/register');
      await expect(page.locator('h1')).toContainText('Create Account');
    });
  });

  test.describe('页面间导航测试', () => {
    test('应该能够在登录和注册页面之间导航', async ({ page }) => {
      // 从登录页面开始
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 导航到注册页面
      await page.locator('a[href="/register"]').click();
      await page.waitForTimeout(100);
      await expect(page).toHaveURL('/register');
      
      // 导航回登录页面
      await page.locator('a[href="/login"]').click();
      await page.waitForTimeout(100);
      await expect(page).toHaveURL('/login');
    });
  });

  test.describe('响应式设计测试', () => {
    test('登录页面在移动设备上应该正常显示', async ({ page }) => {
      // 设置移动设备视口
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/login');
      await page.waitForTimeout(100);
      
      // 验证关键元素可见
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('注册页面在移动设备上应该正常显示', async ({ page }) => {
      // 设置移动设备视口
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/register');
      await page.waitForTimeout(100);
      
      // 验证关键元素可见
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('input[type="text"]')).toBeVisible();
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
      await expect(page.locator('input[type="password"]').last()).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });
  });
});