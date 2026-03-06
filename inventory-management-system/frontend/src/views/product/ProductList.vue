<template>
  <div class="product-list-container">
    <div class="content-card">
      <div class="table-header">
        <h2 class="table-title">商品列表</h2>
        <div class="table-actions">
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            添加商品
          </el-button>
        </div>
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
          
          <el-form-item label="商品分类">
            <el-select
              v-model="searchForm.category_id"
              placeholder="请选择商品分类"
              clearable
              style="width: 150px"
            >
              <el-option
                v-for="item in categories"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          
          <el-form-item label="状态">
            <el-select
              v-model="searchForm.status"
              placeholder="请选择状态"
              clearable
              style="width: 120px"
            >
              <el-option label="启用" value="启用" />
              <el-option label="禁用" value="禁用" />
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
        <el-table-column prop="code" label="商品编码" width="120" />
        <el-table-column prop="name" label="商品名称" show-overflow-tooltip />
        <el-table-column prop="category_name" label="分类" width="120" />
        <el-table-column prop="purchase_price" label="进货价" width="100" align="right">
          <template #default="scope">
            ￥{{ formatMoney(scope.row.purchase_price) }}
          </template>
        </el-table-column>
        <el-table-column prop="selling_price" label="销售价" width="100" align="right">
          <template #default="scope">
            ￥{{ formatMoney(scope.row.selling_price) }}
          </template>
        </el-table-column>
        <el-table-column prop="stock_quantity" label="库存数量" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getStockTagType(scope.row)">
              {{ scope.row.stock_quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="unit" label="单位" width="80" align="center" />
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.status === '启用' ? 'success' : 'danger'">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleEdit(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleDelete(scope.row)"
            >
              删除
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
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Refresh } from '@element-plus/icons-vue'
import { getProducts, deleteProduct } from '@/api/product'
import { getCategories } from '@/api/category'
import { formatMoney, formatDate } from '@/utils/auth'

export default {
  name: 'ProductList',
  components: {
    Plus,
    Search,
    Refresh
  },
  setup() {
    const router = useRouter()
    const loading = ref(false)
    const tableData = ref([])
    const categories = ref([])
    const total = ref(0)
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    const searchForm = reactive({
      search: '',
      category_id: '',
      status: ''
    })
    
    // 获取商品列表
    const fetchProducts = async () => {
      loading.value = true
      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          ...searchForm
        }
        
        const response = await getProducts(params)
        tableData.value = response.products
        total.value = response.total
      } catch (error) {
        console.error('获取商品列表失败:', error)
        ElMessage.error('获取商品列表失败')
      } finally {
        loading.value = false
      }
    }
    
    // 获取分类列表
    const fetchCategories = async () => {
      try {
        const response = await getCategories()
        categories.value = response
      } catch (error) {
        console.error('获取分类列表失败:', error)
      }
    }
    
    // 添加商品
    const handleAdd = () => {
      router.push('/products/add')
    }
    
    // 编辑商品
    const handleEdit = (row) => {
      router.push(`/products/edit/${row.id}`)
    }
    
    // 删除商品
    const handleDelete = (row) => {
      ElMessageBox.confirm(
        `确定要删除商品"${row.name}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await deleteProduct(row.id)
            ElMessage.success('删除成功')
            fetchProducts()
          } catch (error) {
            console.error('删除商品失败:', error)
            ElMessage.error('删除商品失败')
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    // 搜索
    const handleSearch = () => {
      currentPage.value = 1
      fetchProducts()
    }
    
    // 重置搜索
    const handleReset = () => {
      Object.keys(searchForm).forEach(key => {
        searchForm[key] = ''
      })
      currentPage.value = 1
      fetchProducts()
    }
    
    // 分页大小改变
    const handleSizeChange = (size) => {
      pageSize.value = size
      currentPage.value = 1
      fetchProducts()
    }
    
    // 当前页改变
    const handleCurrentChange = (page) => {
      currentPage.value = page
      fetchProducts()
    }
    
    // 获取库存标签类型
    const getStockTagType = (row) => {
      if (row.stock_quantity <= row.stock_alert_threshold) {
        return 'danger'
      } else if (row.stock_quantity <= row.stock_alert_threshold * 2) {
        return 'warning'
      } else {
        return 'success'
      }
    }
    
    onMounted(() => {
      fetchProducts()
      fetchCategories()
    })
    
    return {
      loading,
      tableData,
      categories,
      total,
      currentPage,
      pageSize,
      searchForm,
      handleAdd,
      handleEdit,
      handleDelete,
      handleSearch,
      handleReset,
      handleSizeChange,
      handleCurrentChange,
      getStockTagType,
      formatMoney,
      formatDate
    }
  }
}
</script>

<style scoped>
.product-list-container {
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