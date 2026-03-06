import request from '@/utils/request'

// 获取库存变动记录
export function getInventoryLogs(params) {
  return request({
    url: '/inventory/logs',
    method: 'get',
    params
  })
}

// 采购入库
export function purchaseIn(data) {
  return request({
    url: '/inventory/purchase-in',
    method: 'post',
    data
  })
}

// 销售出库
export function salesOut(data) {
  return request({
    url: '/inventory/sales-out',
    method: 'post',
    data
  })
}

// 获取采购记录
export function getPurchaseRecords(params) {
  return request({
    url: '/inventory/purchase-records',
    method: 'get',
    params
  })
}

// 获取采购记录详情
export function getPurchaseRecordDetails(id) {
  return request({
    url: `/inventory/purchase-records/${id}/details`,
    method: 'get'
  })
}

// 获取销售记录
export function getSalesRecords(params) {
  return request({
    url: '/inventory/sales-records',
    method: 'get',
    params
  })
}

// 获取销售记录详情
export function getSalesRecordDetails(id) {
  return request({
    url: `/inventory/sales-records/${id}/details`,
    method: 'get'
  })
}