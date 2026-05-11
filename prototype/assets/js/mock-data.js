/**
 * 票务系统 - Mock数据文件
 * 用于HTML原型演示
 * 版本：v1.0 | 日期：2026-05-09
 */

// ==================== 景区信息 ====================
const scenicAreaInfo = {
  name: "青山绿水景区",
  // logo已使用SVG替代，无需外部URL
  // logo: "https://via.placeholder.com/...",
  description: "国家4A级旅游景区",
  officialAccount: "青山绿水景区官方公众号",
  customerServicePhone: "400-123-4567"
};

// ==================== 票种数据 ====================
const ticketTypes = [
  {
    id: 1,
    name: "成人票",
    basePrice: 80,
    unit: "人",
    description: "适用于18岁以上成年人",
    limitPerUser: 5,
    status: "available"
  },
  {
    id: 2,
    name: "学生票",
    basePrice: 60,
    unit: "人",
    description: "适用于在校学生(需出示学生证)",
    limitPerUser: 5,
    status: "available"
  }
];

// ==================== 库存数据 ====================
const stockData = {
  // 今日库存(2026-05-09)
  "2026-05-09": {
    ticketTypeId: 1,
    totalStock: 100,
    soldCount: 77,
    remainingStock: 23, // 23张剩余，触发橙色预警
    status: "warning"
  },
  // 明日库存(2026-05-10)
  "2026-05-10": {
    ticketTypeId: 1,
    totalStock: 100,
    soldCount: 50,
    remainingStock: 50,
    status: "normal"
  },
  // 后日库存(2026-05-11)
  "2026-05-11": {
    ticketTypeId: 1,
    totalStock: 100,
    soldCount: 30,
    remainingStock: 70,
    status: "normal"
  }
};

// ==================== 订单数据 ====================
const orderData = {
  // 当前订单(支付成功示例)
  current: {
    orderId: "202605091234567890",
    ticketTypeName: "成人票",
    quantity: 2,
    totalPrice: 160,
    visitDate: "2026-05-09",
    status: "paid",
    createTime: "2026-05-09 16:30:45",
    paymentTime: "2026-05-09 16:31:12",
    qrCodeHash: "hash_abcd1234efgh5678",
    qrCodeRefreshTime: "17:00:45",
    qrCodeExpireTime: "17:01:15"
  },
  // 待支付订单示例
  pending: {
    orderId: "202605091234567891",
    ticketTypeName: "成人票",
    quantity: 1,
    totalPrice: 80,
    visitDate: "2026-05-10",
    status: "pending",
    createTime: "2026-05-09 16:45:30",
    expireTime: "2026-05-09 16:50:30",
    remainingMinutes: 3,
    remainingSeconds: 45
  },
  // 已核销订单示例
  verified: {
    orderId: "202605081234567890",
    ticketTypeName: "成人票",
    quantity: 2,
    totalPrice: 160,
    visitDate: "2026-05-08",
    status: "verified",
    createTime: "2026-05-08 10:00:00",
    verifyTime: "2026-05-08 14:30:00"
  }
};

// ==================== 用户数据 ====================
const userData = {
  openid: "wx_openid_12345678",
  phone: "138****1234",
  name: "张三",
  totalOrders: 3,
  pendingOrders: 1
};

// ==================== 购票须知 ====================
const purchaseNotice = [
  "实名制购票，每个手机号限购5张",
  "购票后30分钟内未支付，订单自动取消",
  "核销码仅当日有效，过期需重新刷新",
  "退票规则：未核销+提前24小时全额退款",
  "旺季时段(周末/节假日)建议提前购票",
  "咨询电话：400-123-4567"
];

// ==================== 退票规则 ====================
const refundRules = [
  "未核销 + 提前24小时申请：全额退款",
  "未核销 + 提前2-24小时申请：扣10%手续费",
  "未核销 + 提前2小时内申请：扣30%手续费",
  "已核销：不可退票",
  "特殊活动票：一律不退(购票时需确认)"
];

// ==================== 页面导航路径 ====================
const pageRoutes = {
  auth: "auth.html",
  home: "home.html",
  buy: "buy.html",
  success: "success.html",
  order: "order.html"
};

// ==================== 工具函数 ====================
/**
 * 格式化价格显示
 * @param {number} price 价格
 * @returns {string} 格式化后的价格字符串
 */
function formatPrice(price) {
  return "¥" + price;
}

/**
 * 格式化日期显示
 * @param {string} dateStr 日期字符串
 * @returns {string} 格式化后的日期
 */
function formatDate(dateStr) {
  const date = new Date(dateStr);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${month}月${day}日`;
}

/**
 * 获取库存状态文本
 * @param {number} remaining 剩余库存
 * @returns {object} 状态文本和样式类
 */
function getStockStatus(remaining) {
  if (remaining > 50) {
    return { text: "", class: "stock-normal", borderClass: "" };
  } else if (remaining > 10) {
    return {
      text: `仅剩${remaining}张`,
      class: "stock-warning",
      borderClass: "stock-warning-border"
    };
  } else if (remaining > 5) {
    return {
      text: `仅剩${remaining}张`,
      class: "stock-urgent",
      borderClass: "stock-urgent-border"
    };
  } else {
    return {
      text: `仅剩${remaining}张,即将售罄!`,
      class: "stock-critical stock-blink",
      borderClass: "stock-critical-border"
    };
  }
}

/**
 * 模拟Toast提示
 * @param {string} message 提示消息
 * @param {string} type 类型(success/error/info)
 */
function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type} show`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 300);
  }, 3000);
}

/**
 * 模拟页面跳转
 * @param {string} pageName 页面名称
 */
function navigateTo(pageName) {
  const pageUrl = pageRoutes[pageName];
  if (pageUrl) {
    window.location.href = pageUrl;
  }
}

/**
 * 模拟核销码刷新
 * @returns {object} 新的核销码数据
 */
function refreshQRCode() {
  const newTime = new Date();
  const hours = newTime.getHours().toString().padStart(2, "0");
  const minutes = newTime.getMinutes().toString().padStart(2, "0");
  const seconds = newTime.getSeconds().toString().padStart(2, "0");

  return {
    qrCodeHash: "hash_" + Math.random().toString(36).substring(7),
    qrCodeRefreshTime: `${hours}:${minutes}:${seconds}`,
    qrCodeExpireTime: `${hours}:${minutes + 1}:${seconds}`
  };
}

/**
 * 模拟数量选择器交互
 * @param {string} action 操作类型(add/reduce)
 * @param {number} current 当前数量
 * @param {number} min 最小值
 * @param {number} max 最大值
 * @returns {number} 新的数量
 */
function updateQuantity(action, current, min = 1, max = 5) {
  if (action === "add" && current < max) {
    return current + 1;
  } else if (action === "reduce" && current > min) {
    return current - 1;
  }
  return current;
}

/**
 * 模拟支付处理
 * @param {function} callback 支付完成回调
 */
function simulatePayment(callback) {
  // 模拟支付加载状态
  showToast("支付处理中...", "info");

  setTimeout(() => {
    showToast("支付成功!", "success");
    setTimeout(() => {
      callback();
    }, 1000);
  }, 2000);
}

/**
 * 模拟授权流程
 * @param {function} callback 授权完成回调
 */
function simulateAuth(callback) {
  showToast("正在登录...", "info");

  setTimeout(() => {
    showToast("授权成功!", "success");
    setTimeout(() => {
      callback();
    }, 500);
  }, 1500);
}

/**
 * 切换大字模式
 */
function toggleLargeTextMode() {
  document.body.classList.toggle("large-text-mode");
  const isLarge = document.body.classList.contains("large-text-mode");
  showToast(isLarge ? "大字模式已开启" : "大字模式已关闭", "success");
}

/**
 * 折叠面板交互
 * @param {HTMLElement} headerElement 折叠面板头部元素
 */
function toggleCollapsible(headerElement) {
  const content = headerElement.nextElementSibling;
  const isActive = headerElement.classList.contains("active");

  if (isActive) {
    headerElement.classList.remove("active");
    content.classList.remove("active");
  } else {
    headerElement.classList.add("active");
    content.classList.add("active");
  }
}

/**
 * 更新倒计时显示
 * @param {number} remainingSeconds 剩余秒数
 * @returns {string} 格式化的倒计时文本
 */
function formatCountdown(remainingSeconds) {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  return `剩余${minutes}分${seconds}秒`;
}

/**
 * 生成模拟核销二维码图片URL
 * @returns {string} 二维码图片URL
 */
function generateQRCodeURL() {
  // 二维码已使用SVG实现，此函数保留但不返回外部URL
  // return "https://via.placeholder.com/200x200/FFFFFF/2E7D32?text=二维码";
  return null; // SVG二维码无需URL
}

/**
 * 检查是否为大字模式
 * @returns {boolean} 是否为大字模式
 */
function isLargeTextMode() {
  return document.body.classList.contains("large-text-mode");
}

/**
 * 获取当前日期的快捷选择按钮文本
 * @param {number} daysOffset 天数偏移(0=今天,1=明天,2=后天)
 * @returns {object} 按钮文本和日期值
 */
function getQuickDateButton(daysOffset) {
  const today = new Date();
  const targetDate = new Date(today.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  const month = targetDate.getMonth() + 1;
  const day = targetDate.getDate();

  let label = "";
  if (daysOffset === 0) {
    label = "今天";
  } else if (daysOffset === 1) {
    label = "明天";
  } else if (daysOffset === 2) {
    label = "后天";
  }

  return {
    label: label,
    date: `${month}月${day}日`,
    value: targetDate.toISOString().split("T")[0]
  };
}

/**
 * 验证订单状态
 * @param {string} status 订单状态
 * @returns {object} 状态文本和样式类
 */
function getOrderStatusInfo(status) {
  const statusMap = {
    pending: { text: "待支付", class: "pending" },
    paid: { text: "已支付", class: "paid" },
    verified: { text: "已核销", class: "success" },
    refunded: { text: "已退款", class: "disabled" },
    cancelled: { text: "已取消", class: "disabled" }
  };

  return statusMap[status] || { text: "未知状态", class: "disabled" };
}

// ==================== 初始化函数 ====================
/**
 * 页面初始化函数
 * 在每个页面加载时调用
 */
function initPage() {
  // 设置页面容器宽度
  const container = document.querySelector(".page-container");
  if (container) {
    container.style.maxWidth = "428px";
  }

  // 检查是否需要显示未完成订单提示
  if (userData.pendingOrders > 0) {
    showPendingOrderTip();
  }
}

/**
 * 显示未完成订单提示
 */
function showPendingOrderTip() {
  const tip = document.createElement("div");
  tip.className = "pending-order-tip";
  tip.innerHTML = `
    <span>您有${userData.pendingOrders}个未完成订单</span>
    <a href="${pageRoutes.order}">继续支付</a>
  `;
  document.querySelector(".page-header").appendChild(tip);
}

// ==================== 导出模块(供HTML页面使用) ====================
// 注意：这是纯前端Mock数据，无需模块导出
// 所有变量和函数直接通过script标签引入即可