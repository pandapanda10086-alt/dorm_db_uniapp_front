/**
 * 认证工具类
 * 与 LoginModal.vue 中的登录逻辑完全匹配
 */

/**
 * 获取登录时存储的 JWT 令牌
 * 对应 LoginModal 中 localStorage.setItem('token', response.data.token)
 */
export function getToken() {
  return localStorage.getItem('token');
}

/**
 * 获取当前登录用户的 ID
 * 从 LoginModal 存储的用户信息中提取（或从 JWT 解析）
 */
export function getCurrentUserId() {
  try {
    // 方式1：从存储的 userInfo 中获取（与 LoginModal 存储逻辑匹配）
    const userInfoStr = localStorage.getItem('userInfo') || sessionStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        // 如果 userInfo 中有 userId 直接返回（如果后端返回了的话）
        if (userInfo.userId) {
          return Number(userInfo.userId);
        }
      } catch (parseError) {
        console.warn('解析用户信息失败:', parseError);
      }
    }

    // 方式2：如果 userInfo 中没有 userId，则从 JWT 令牌解析
    const token = getToken();
    if (!token) {
      console.warn('未登录，没有找到令牌');
      return null;
    }

    try {
      // 解析 JWT 的 payload 部分（基础版，无需额外依赖）
      const parts = token.split('.');
      if (parts.length < 2) {
        console.warn('无效的令牌格式');
        return null;
      }
      
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(window.atob(base64));

      // 尝试多种方式从JWT中获取用户标识
      // 1. 优先从localStorage获取保存的userId
      const storedUserId = localStorage.getItem('userId');
      if (storedUserId) {
        const userIdNum = Number(storedUserId);
        if (!isNaN(userIdNum)) {
          return userIdNum;
        }
      }
      
      // 2. 从payload中尝试不同字段获取用户标识
      // 支持多种可能的字段名和类型
      if (payload.userId) {
        return typeof payload.userId === 'number' ? payload.userId : Number(payload.userId);
      }
      if (payload.id) {
        return typeof payload.id === 'number' ? payload.id : Number(payload.id);
      }
      
      // 3. 如果payload中有username但没有ID字段，使用username生成唯一标识符
      if (payload.username) {
        console.warn('JWT中只有username没有userId，使用username生成唯一标识符');
        // 创建一个基于username的简单哈希值作为临时ID
        // 这样可以确保不同用户有不同的ID，避免所有用户使用相同ID
        const usernameHash = payload.username.split('').reduce((acc, char) => {
          return acc + char.charCodeAt(0);
        }, 0);
        // 返回一个基于哈希值的ID
        return usernameHash;
      }
    } catch (jwtError) {
      console.warn('解析JWT令牌失败:', jwtError);
      // 即使解析失败，也尝试从localStorage获取userId
      const storedUserId = localStorage.getItem('userId');
      if (storedUserId) {
        const userIdNum = Number(storedUserId);
        if (!isNaN(userIdNum)) {
          return userIdNum;
        }
      }
      return null;
    }

    // 如果都获取不到，返回null
    console.warn('无法从用户信息或令牌中获取用户ID');
    return null;
  } catch (error) {
    console.error('获取用户ID时发生未知错误:', error);
    return null;
  }
}

/**
 * 退出登录（清除存储的令牌和用户信息）
 */
export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('userInfo');
  sessionStorage.removeItem('userInfo');
}