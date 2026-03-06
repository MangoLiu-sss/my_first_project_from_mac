<template>
  <div class="sales-order-detail-container">
    <div class="content-card">
      <div class="detail-header">
        <h2 class="detail-title">订单详情</h2>
        <el-button @click="$router.go(-1)">返回</el-button>
      </div>
      
      <div v-loading="loading" class="detail-content">
        <el-descriptions v-if="orderDetail" :column="2" border>
          <el-descriptions-item label="订单编号">
            {{ orderDetail.order_number }}
          </el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getOrderStatusType(orderDetail.status)">
              {{ orderDetail.status }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="客户姓名">
            {{ orderDetail.customer_name || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="联系电话">
            {{ orderDetail.customer_phone || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="订单金额">
            ￥{{ formatMoney(orderDetail.total_amount) }}
          </el-descriptions-item>
          <el-descriptions-item label="创建人">
            {{ orderDetail.created_by_name }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间" :span="2">
            {{ formatDate(orderDetail.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="orderDetail.notes" label="备注" :span="2">
            {{ orderDetail.notes }}
          </el-descriptions-item>
        </el-descriptions>
        
        <div class="order-items">
          <h3>订单商品</h3>
          <el-table :data="orderDetail.items" style="width: 100%">
            <el-table-column prop="product_code" label="商品编码" width="120" />
            <el-table-column prop="product_name" label="商品名称" />
            <el-table-column prop="quantity" label="数量" width="100" align="center" />
            <el-table-column prop="unit_price" label="单价" width="120" align="right">
              <template #default="scope">
                ￥{{ formatMoney(scope.row.unit_price) }}
              </template>
            </el-table-column>
            <el-table-column prop="total_price" label="小计" width="120" align="right">
              <template #default="scope">
                ￥{{ formatMoney(scope.row.total_price) }}
              </template>
            </el-table-column>
          </el-table>
        </div>
        
        <div class="order-actions" v-if="orderDetail.status === '待处理' && isAdmin">
          <el-button type="success" @click="handleComplete">完成订单</el-button>
          <el-button type="warning" @click="handleCancel">取消订单</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getSalesOrderById, updateSalesOrderStatus, cancelSalesOrder } from '@/api/sales'
import { formatMoney, formatDate } from '@/utils/auth'

export default {
  name: 'SalesOrderDetail',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const store = useStore()
    const loading = ref(false)
    const orderDetail = ref(null)
    
    const isAdmin = computed(() => store.getters.isAdmin)
    
    // 获取订单详情
    const fetchOrderDetail = async () => {
      loading.value = true
      try {
        const response = await getSalesOrderById(route.params.id)
        orderDetail.value = response
      } catch (error) {
        console.error('获取订单详情失败:', error)
        ElMessage.error('获取订单详情失败')
        router.push('/sales/orders')
      } finally {
        loading.value = false
      }
    }
    
    // 完成订单
    const handleComplete = () => {
      ElMessageBox.confirm(
        `确定要完成订单"${orderDetail.value.order_number}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await updateSalesOrderStatus(route.params.id, '已完成')
            ElMessage.success('订单已完成，库存已自动扣减')
            // 更新本地数据
            orderDetail.value.status = '已完成'
          } catch (error) {
            console.error('完成订单失败:', error)
            if (error.response && error.response.data && error.response.data.error) {
              ElMessage.error(error.response.data.error)
            } else {
              ElMessage.error('完成订单失败')
            }
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    // 取消订单
    const handleCancel = () => {
      ElMessageBox.confirm(
        `确定要取消订单"${orderDetail.value.order_number}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await cancelSalesOrder(route.params.id)
            ElMessage.success('订单已取消，库存已恢复')
            // 更新本地数据
            orderDetail.value.status = '已取消'
          } catch (error) {
            console.error('取消订单失败:', error)
            if (error.response && error.response.data && error.response.data.error) {
              ElMessage.error(error.response.data.error)
            } else {
              ElMessage.error('取消订单失败')
            }
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    // 获取订单状态类型
    const getOrderStatusType = (status) => {
      switch (status) {
        case '待处理':
          return 'warning'
        case '已完成':
          return 'success'
        case '已取消':
          return 'danger'
        default:
          return 'info'
      }
    }
    
    onMounted(() => {
      fetchOrderDetail()
    })
    
    return {
      loading,
      orderDetail,
      isAdmin,
      handleComplete,
      handleCancel,
      getOrderStatusType,
      formatMoney,
      formatDate
    }
  }
}
</script>

<style scoped>
.sales-order-detail-container {
  width: 100%;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.detail-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.detail-content {
  min-height: 200px;
}

.order-items {
  margin-top: 20px;
}

.order-items h3 {
  margin-bottom: 15px;
  font-size: 16px;
  color: #303133;
}

.order-actions {
  margin-top: 20px;
  text-align: center;
}
</style>