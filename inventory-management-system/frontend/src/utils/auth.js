const TOKEN_KEY = 'inventory_token'
const USER_KEY = 'inventory_user'

// 获取token
export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

// 设置token
export function setToken(token) {
  return localStorage.setItem(TOKEN_KEY, token)
}

// 移除token
export function removeToken() {
  return localStorage.removeItem(TOKEN_KEY)
}

// 获取用户信息
export function getUser() {
  const userStr = localStorage.getItem(USER_KEY)
  if (userStr) {
    try {
      return JSON.parse(userStr)
    } catch (e) {
      console.error('解析用户信息失败', e)
      return null
    }
  }
  return null
}

// 设置用户信息
export function setUser(user) {
  return localStorage.setItem(USER_KEY, JSON.stringify(user))
}

// 移除用户信息
export function removeUser() {
  return localStorage.removeItem(USER_KEY)
}

// 清除所有认证信息
export function clearAuth() {
  removeToken()
  removeUser()
}

// 检查是否有权限
export function hasPermission(permission) {
  const user = getUser()
  if (!user) return false
  
  // 管理员拥有所有权限
  if (user.role === '管理员') return true
  
  // 普通用户只能访问销售相关功能
  if (permission === 'sales') return true
  
  return false
}

// 格式化日期
export function formatDate(date, format = 'YYYY-MM-DD') {
  if (!date) return ''
  
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
}

// 格式化金额
export function formatMoney(amount, decimals = 2) {
  if (isNaN(amount)) return '0.00'
  return parseFloat(amount).toFixed(decimals)
}