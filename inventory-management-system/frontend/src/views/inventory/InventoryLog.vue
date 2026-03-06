<template>
  <div class="inventory-log-container">
    <div class="content-card">
      <div class="table-header">
        <h2 class="table-title">库存记录</h2>
      </div>
      
      <!-- 搜索区域 -->
      <div class="search-form">
        <el-form :inline="true" :model="searchForm" class="search-form-content">
          <el-form-item label="商品名称">
            <el-input
              v-model="searchForm.search"
              placeholder="请输入商品名称或编码"
              clearable
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="类型">
            <el-select
              v-model="searchForm.type"
              placeholder="请选择类型"
              clearable
              style="width: 120px"
            >
              <el-option label="采购入库" value="采购入库" />
              <el-option label="销售出库" value="销售出库" />
              <el-option label="盘盈入库" value="盘盈入库" />
              <el-option label="盘亏出库" value="盘亏出库" />
              <el-option label="报损出库" value="报损出库" />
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
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="product_code" label="商品编码" width="120" />
        <el-table-column prop="product_name" label="商品名称" show-overflow-tooltip />
        <el-table-column prop="type" label="类型" width="120">
          <template #default="scope">
            <el-tag :type="getTypeTagType(scope.row.type)">
              {{ scope.row.type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="100" align="center">
          <template #default="scope">
            <span :class="{ 'text-danger': scope.row.quantity < 0 }">
              {{ scope.row.quantity > 0 ? '+' : '' }}{{ scope.row.quantity }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="notes" label="备注" show-overflow-tooltip />
        <el-table-column prop="created_by_name" label="操作人" width="100" />
        <el-table-column prop="created_at" label="操作时间" width="160">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import { getInventoryLogs } from '@/api/inventory'
import { formatDate } from '@/utils/auth'

export default {
  name: 'InventoryLog',
  components: {
    Search,
    Refresh
  },
  setup() {
    const loading = ref(false)
    const tableData = ref([])
    const total = ref(0)
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    const searchForm = reactive({
      search: '',
      type: ''
    })
    
    // 获取库存记录
    const fetchInventoryLogs = async () => {
      loading.value = true
      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          ...searchForm
        }
        
        const response = await getInventoryLogs(params)
        tableData.value = response.logs
        total.value = response.total
      } catch (error) {
        console.error('获取库存记录失败:', error)
        ElMessage.error('获取库存记录失败')
      } finally {
        loading.value = false
      }
    }
    
    // 搜索
    const handleSearch = () => {
      currentPage.value = 1
      fetchInventoryLogs()
    }
    
    // 重置搜索
    const handleReset = () => {
      Object.keys(searchForm).forEach(key => {
        searchForm[key] = ''
      })
      currentPage.value = 1
      fetchInventoryLogs()
    }
    
    // 分页大小改变
    const handleSizeChange = (size) => {
      pageSize.value = size
      currentPage.value = 1
      fetchInventoryLogs()
    }
    
    // 当前页改变
    const handleCurrentChange = (page) => {
      currentPage.value = page
      fetchInventoryLogs()
    }
    
    // 获取类型标签类型
    const getTypeTagType = (type) => {
      switch (type) {
        case '采购入库':
        case '盘盈入库':
          return 'success'
        case '销售出库':
        case '盘亏出库':
        case '报损出库':
          return 'danger'
        default:
          return 'info'
      }
    }
    
    onMounted(() => {
      fetchInventoryLogs()
    })
    
    return {
      loading,
      tableData,
      total,
      currentPage,
      pageSize,
      searchForm,
      handleSearch,
      handleReset,
      handleSizeChange,
      handleCurrentChange,
      getTypeTagType,
      formatDate
    }
  }
}
</script>

<style scoped>
.inventory-log-container {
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

.text-danger {
  color: #f56c6c;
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