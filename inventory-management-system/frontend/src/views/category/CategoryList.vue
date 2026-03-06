<template>
  <div class="category-list-container">
    <div class="content-card">
      <div class="table-header">
        <h2 class="table-title">商品分类</h2>
        <div class="table-actions">
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            添加分类
          </el-button>
        </div>
      </div>
      
      <!-- 数据表格 -->
      <el-table
        v-loading="loading"
        :data="tableData"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="分类名称" />
        <el-table-column prop="description" label="描述" show-overflow-tooltip />
        <el-table-column prop="product_count" label="商品数量" width="120" align="center">
          <template #default="scope">
            <el-tag>{{ scope.row.product_count }}</el-tag>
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
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { getCategories, deleteCategory } from '@/api/category'
import { formatDate } from '@/utils/auth'

export default {
  name: 'CategoryList',
  components: {
    Plus
  },
  setup() {
    const router = useRouter()
    const loading = ref(false)
    const tableData = ref([])
    
    // 获取分类列表
    const fetchCategories = async () => {
      loading.value = true
      try {
        const response = await getCategories()
        tableData.value = response
      } catch (error) {
        console.error('获取分类列表失败:', error)
        ElMessage.error('获取分类列表失败')
      } finally {
        loading.value = false
      }
    }
    
    // 添加分类
    const handleAdd = () => {
      router.push('/categories/add')
    }
    
    // 编辑分类
    const handleEdit = (row) => {
      router.push(`/categories/edit/${row.id}`)
    }
    
    // 删除分类
    const handleDelete = (row) => {
      if (row.product_count > 0) {
        ElMessage.error('该分类下存在商品，无法删除')
        return
      }
      
      ElMessageBox.confirm(
        `确定要删除分类"${row.name}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await deleteCategory(row.id)
            ElMessage.success('删除成功')
            fetchCategories()
          } catch (error) {
            console.error('删除分类失败:', error)
            ElMessage.error('删除分类失败')
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    onMounted(() => {
      fetchCategories()
    })
    
    return {
      loading,
      tableData,
      handleAdd,
      handleEdit,
      handleDelete,
      formatDate
    }
  }
}
</script>

<style scoped>
.category-list-container {
  width: 100%;
  height: 100%;
}
</style>