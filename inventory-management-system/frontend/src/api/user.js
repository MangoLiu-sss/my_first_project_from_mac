import request from '@/utils/request'

// 获取用户列表
export function getUsers() {
  return request({
    url: '/users',
    method: 'get'
  })
}

// 根据ID获取用户详情
export function getUserById(id) {
  return request({
    url: `/users/${id}`,
    method: 'get'
  })
}

// 创建用户
export function createUser(data) {
  return request({
    url: '/users',
    method: 'post',
    data
  })
}

// 更新用户信息
export function updateUser(id, data) {
  return request({
    url: `/users/${id}`,
    method: 'put',
    data
  })
}

// 修改密码
export function changePassword(id, currentPassword, newPassword) {
  return request({
    url: `/users/${id}/password`,
    method: 'put',
    data: {
      currentPassword,
      newPassword
    }
  })
}

// 管理员修改用户密码
export function changeUserPassword(id, data) {
  return request({
    url: `/users/${id}/password`,
    method: 'put',
    data
  })
}

// 删除用户
export function deleteUser(id) {
  return request({
    url: `/users/${id}`,
    method: 'delete'
  })
}