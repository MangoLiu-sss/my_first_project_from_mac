<template>
  <div class="user-list-container">
    <div class="content-card">
      <div class="table-header">
        <h2 class="table-title">用户管理</h2>
        <div class="table-actions">
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            添加用户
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
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="real_name" label="真实姓名" />
        <el-table-column prop="role" label="角色" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.role === '管理员' ? 'danger' : 'primary'">
              {{ scope.row.role }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="电话" width="130" />
        <el-table-column prop="email" label="邮箱" show-overflow-tooltip />
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleEdit(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="warning"
              size="small"
              @click="handleChangePassword(scope.row)"
            >
              改密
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
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { getUsers, deleteUser } from '@/api/user'
import { formatDate } from '@/utils/auth'

export default {
  name: 'UserList',
  components: {
    Plus
  },
  setup() {
    const router = useRouter()
    const store = useStore()
    const loading = ref(false)
    const tableData = ref([])
    
    // 当前用户ID
    const currentUserId = computed(() => store.state.user?.id)
    
    // 获取用户列表
    const fetchUsers = async () => {
      loading.value = true
      try {
        const response = await getUsers()
        tableData.value = response
      } catch (error) {
        console.error('获取用户列表失败:', error)
        ElMessage.error('获取用户列表失败')
      } finally {
        loading.value = false
      }
    }
    
    // 添加用户
    const handleAdd = () => {
      router.push('/users/add')
    }
    
    // 编辑用户
    const handleEdit = (row) => {
      router.push(`/users/edit/${row.id}`)
    }
    
    // 修改密码
    const handleChangePassword = (row) => {
      router.push(`/users/change-password/${row.id}`)
    }
    
    // 删除用户
    const handleDelete = (row) => {
      // 不能删除自己
      if (row.id === currentUserId.value) {
        ElMessage.error('不能删除自己的账号')
        return
      }
      
      ElMessageBox.confirm(
        `确定要删除用户"${row.real_name}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await deleteUser(row.id)
            ElMessage.success('删除成功')
            fetchUsers()
          } catch (error) {
            console.error('删除用户失败:', error)
            ElMessage.error('删除用户失败')
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    onMounted(() => {
      fetchUsers()
    })
    
    return {
      loading,
      tableData,
      handleAdd,
      handleEdit,
      handleChangePassword,
      handleDelete,
      formatDate
    }
  }
}
</script>

<style scoped>
.user-list-container {
  width: 100%;
  height: 100%;
}
</style>