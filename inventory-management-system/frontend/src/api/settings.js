import request from '@/utils/request'

// 获取系统设置
export function getSettings() {
  return request({
    url: '/settings',
    method: 'get'
  })
}

// 更新系统设置
export function updateSettings(data) {
  return request({
    url: '/settings',
    method: 'put',
    data
  })
}

// 创建数据备份
export function createBackup() {
  return request({
    url: '/settings/backup',
    method: 'post'
  })
}

// 获取备份历史
export function getBackupHistory() {
  return request({
    url: '/settings/backups',
    method: 'get'
  })
}

// 删除备份
export function deleteBackup(id) {
  return request({
    url: `/settings/backups/${id}`,
    method: 'delete'
  })
}