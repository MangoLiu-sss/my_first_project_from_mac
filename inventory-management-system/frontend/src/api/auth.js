import request from '@/utils/request'

// 用户登录
export function login(username, password) {
  return request({
    url: '/auth/login',
    method: 'post',
    data: {
      username,
      password
    }
  })
}

// 获取当前用户信息
export function getCurrentUser() {
  return request({
    url: '/auth/user',
    method: 'get'
  })
}

// 验证token有效性
export function verifyToken() {
  return request({
    url: '/auth/verify',
    method: 'get'
  })
}