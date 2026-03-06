import request from '@/utils/request'

// 获取仪表盘数据
export function getDashboardData() {
  return request({
    url: '/dashboard',
    method: 'get'
  })
}

// 获取简化版仪表盘数据（适用于普通用户）
export function getSimpleDashboardData() {
  return request({
    url: '/dashboard/simple',
    method: 'get'
  })
}