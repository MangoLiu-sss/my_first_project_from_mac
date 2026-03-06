<template>
  <div class="sales-order-list-container">
    <div class="content-card">
      <div class="table-header">
        <h2 class="table-title">销售订单</h2>
        <div class="table-actions">
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            创建订单
          </el-button>
        </div>
      </div>
      
      <!-- 搜索区域 -->
      <div class="search-form">
        <el-form :inline="true" :model="searchForm" class="search-form-content">
          <el-form-item label="客户姓名">
            <el-input
              v-model="searchForm.customer_name"
              placeholder="请输入客户姓名"
              clearable
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="订单状态">
            <el-select
              v-model="searchForm.status"
              placeholder="请选择订单状态"
              clearable
              style="width: 120px"
            >
              <el-option label="待处理" value="待处理" />
              <el-option label="已完成" value="已完成" />
              <el-option label="已取消" value="已取消" />
            </el-select>
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">
              <el-icon><Refresh /></el-icon>
              重置
            </el-button>
          </el-form-item>
        </el-form>
      </div>
      
      <!-- 数据表格 -->
      <el-table
        v-loading="loading"
        :data="tableData"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="order_number" label="订单编号" width="160" />
        <el-table-column prop="customer_name" label="客户姓名" />
        <el-table-column prop="total_amount" label="订单金额" width="120" align="right">
          <template #default="scope">
            ￥{{ formatMoney(scope.row.total_amount) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getOrderStatusType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_by_name" label="创建人" width="100" />
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleView(scope.row)"
            >
              查看
            </el-button>
            <el-button
              v-if="scope.row.status === '待处理' && isAdmin"
              type="success"
              size="small"
              @click="handleComplete(scope.row)"
            >
              完成
            </el-button>
            <el-button
              v-if="scope.row.status === '待处理' && isAdmin"
              type="warning"
              size="small"
              @click="handleCancel(scope.row)"
            >
              取消
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Refresh } from '@element-plus/icons-vue'
import { getSalesOrders, updateSalesOrderStatus, cancelSalesOrder } from '@/api/sales'
import { formatMoney, formatDate } from '@/utils/auth'

export default {
  name: 'SalesOrderList',
  components: {
    Plus,
    Search,
    Refresh
  },
  setup() {
    const router = useRouter()
    const store = useStore()
    const loading = ref(false)
    const tableData = ref([])
    const total = ref(0)
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    const isAdmin = computed(() => store.getters.isAdmin)
    
    const searchForm = reactive({
      customer_name: '',
      status: ''
    })
    
    // 获取销售订单列表
    const fetchSalesOrders = async () => {
      loading.value = true
      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          ...searchForm
        }
        
        const response = await getSalesOrders(params)
        tableData.value = response.orders
        total.value = response.total
      } catch (error) {
        console.error('获取销售订单列表失败:', error)
        ElMessage.error('获取销售订单列表失败')
      } finally {
        loading.value = false
      }
    }
    
    // 添加订单
    const handleAdd = () => {
      router.push('/sales/orders/add')
    }
    
    // 查看订单详情
    const handleView = (row) => {
      router.push(`/sales/orders/${row.id}`)
    }
    
    // 完成订单
    const handleComplete = (row) => {
      ElMessageBox.confirm(
        `确定要完成订单"${row.order_number}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await updateSalesOrderStatus(row.id, '已完成')
            ElMessage.success('订单已完成')
            fetchSalesOrders()
          } catch (error) {
            console.error('完成订单失败:', error)
            ElMessage.error('完成订单失败')
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    // 取消订单
    const handleCancel = (row) => {
      ElMessageBox.confirm(
        `确定要取消订单"${row.order_number}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await cancelSalesOrder(row.id)
            ElMessage.success('订单已取消')
            fetchSalesOrders()
          } catch (error) {
            console.error('取消订单失败:', error)
            ElMessage.error('取消订单失败')
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    // 搜索
    const handleSearch = () => {
      currentPage.value = 1
      fetchSalesOrders()
    }
    
    // 重置搜索
    const handleReset = () => {
      Object.keys(searchForm).forEach(key => {
        searchForm[key] = ''
      })
      currentPage.value = 1
      fetchSalesOrders()
    }
    
    // 分页大小改变
    const handleSizeChange = (size) => {
      pageSize.value = size
      currentPage.value = 1
      fetchSalesOrders()
    }
    
    // 当前页改变
    const handleCurrentChange = (page) => {
      currentPage.value = page
      fetchSalesOrders()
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
      fetchSalesOrders()
    })
    
    return {
      loading,
      tableData,
      total,
      currentPage,
      pageSize,
      searchForm,
      isAdmin,
      handleAdd,
      handleView,
      handleComplete,
      handleCancel,
      handleSearch,
      handleReset,
      handleSizeChange,
      handleCurrentChange,
      getOrderStatusType,
      formatMoney,
      formatDate
    }
  }
}
</script>

<style scoped>
.sales-order-list-container {
  width: 100%;
  height: 100%;
}

.search-form {
  margin-bottom: 20px;
  padding: 20px;
  background-color: #f9f9f9;
  border-radius: 4px;
}

.search-form-content {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

@media (max-width: 768px) {
  .search-form {
    padding: 15px;
  }
  
  .search-form-content {
    flex-direction: column;
  }
  
  .el-form-item {
    margin-right: 0;
    margin-bottom: 15px;
  }
  
  .pagination-container {
    justify-content: center;
  }
}
</style>