import request from '@/utils/request'

// 获取销售订单列表
export function getSalesOrders(params) {
  return request({
    url: '/sales',
    method: 'get',
    params
  })
}

// 根据ID获取销售订单详情
export function getSalesOrderById(id) {
  return request({
    url: `/sales/${id}`,
    method: 'get'
  })
}

// 创建销售订单
export function createSalesOrder(data) {
  return request({
    url: '/sales',
    method: 'post',
    data
  })
}

// 更新销售订单状态
export function updateSalesOrderStatus(id, status) {
  return request({
    url: `/sales/${id}/status`,
    method: 'put',
    data: { status }
  })
}

// 取消销售订单
export function cancelSalesOrder(id) {
  return request({
    url: `/sales/${id}/cancel`,
    method: 'put'
  })
}

// 获取销售统计数据
export function getSalesStatistics() {
  return request({
    url: '/sales/statistics/data',
    method: 'get'
  })
}