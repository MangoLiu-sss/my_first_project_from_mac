<template>
  <div class="profile-container">
    <div class="content-card">
      <div class="profile-header">
        <h2 class="profile-title">个人资料</h2>
      </div>
      
      <el-row :gutter="20">
        <el-col :span="8">
          <div class="avatar-section">
            <el-avatar :size="120" :icon="UserFilled" />
            <div class="user-info">
              <h3>{{ userInfo?.real_name }}</h3>
              <p>{{ userInfo?.role }}</p>
            </div>
          </div>
        </el-col>
        
        <el-col :span="16">
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-width="100px"
            class="profile-form"
          >
            <el-form-item label="用户名">
              <el-input v-model="form.username" disabled />
            </el-form-item>
            
            <el-form-item label="真实姓名">
              <el-input v-model="form.real_name" disabled />
            </el-form-item>
            
            <el-form-item label="角色">
              <el-input v-model="form.role" disabled />
            </el-form-item>
            
            <el-form-item label="电话">
              <el-input v-model="form.phone" />
            </el-form-item>
            
            <el-form-item label="邮箱">
              <el-input v-model="form.email" />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleUpdate" :loading="loading">
                更新资料
              </el-button>
              <el-button @click="showPasswordDialog = true">
                修改密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-col>
      </el-row>
    </div>
    
    <!-- 修改密码对话框 -->
    <el-dialog v-model="showPasswordDialog" title="修改密码" width="400px">
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="100px"
      >
        <el-form-item label="当前密码" prop="currentPassword">
          <el-input
            v-model="passwordForm.currentPassword"
            type="password"
            placeholder="请输入当前密码"
            show-password
          />
        </el-form-item>
        
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
        
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showPasswordDialog = false">取消</el-button>
          <el-button type="primary" @click="handleChangePassword" :loading="passwordLoading">
            确定
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { UserFilled } from '@element-plus/icons-vue'
import { getUserById, updateUser, changePassword } from '@/api/user'

export default {
  name: 'Profile',
  components: {
    UserFilled
  },
  setup() {
    const store = useStore()
    const formRef = ref()
    const passwordFormRef = ref()
    const loading = ref(false)
    const passwordLoading = ref(false)
    const showPasswordDialog = ref(false)
    
    // 用户信息
    const userInfo = computed(() => store.state.user)
    const userId = computed(() => userInfo.value?.id)
    
    // 表单数据
    const form = reactive({
      username: '',
      real_name: '',
      role: '',
      phone: '',
      email: ''
    })
    
    // 密码表单数据
    const passwordForm = reactive({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
    
    // 表单验证规则
    const rules = {
      phone: [
        { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
      ],
      email: [
        { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
      ]
    }
    
    // 密码表单验证规则
    const passwordRules = {
      currentPassword: [
        { required: true, message: '请输入当前密码', trigger: 'blur' }
      ],
      newPassword: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '密码长度至少6位', trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请再次输入新密码', trigger: 'blur' },
        {
          validator: (rule, value, callback) => {
            if (value !== passwordForm.newPassword) {
              callback(new Error('两次输入密码不一致'))
            } else {
              callback()
            }
          },
          trigger: 'blur'
        }
      ]
    }
    
    // 获取用户详情
    const fetchUserDetail = async () => {
      if (!userId.value) return
      
      try {
        const response = await getUserById(userId.value)
        Object.keys(form).forEach(key => {
          if (response[key] !== undefined) {
            form[key] = response[key]
          }
        })
      } catch (error) {
        console.error('获取用户详情失败:', error)
        ElMessage.error('获取用户详情失败')
      }
    }
    
    // 更新资料
    const handleUpdate = async () => {
      if (!formRef.value || !userId.value) return
      
      try {
        await formRef.value.validate()
        loading.value = true
        
        await updateUser(userId.value, {
          phone: form.phone,
          email: form.email
        })
        
        ElMessage.success('资料更新成功')
        fetchUserDetail()
      } catch (error) {
        console.error('更新资料失败:', error)
        ElMessage.error('更新资料失败')
      } finally {
        loading.value = false
      }
    }
    
    // 修改密码
    const handleChangePassword = async () => {
      if (!passwordFormRef.value || !userId.value) return
      
      try {
        await passwordFormRef.value.validate()
        passwordLoading.value = true
        
        await changePassword(
          userId.value,
          passwordForm.currentPassword,
          passwordForm.newPassword
        )
        
        ElMessage.success('密码修改成功')
        showPasswordDialog.value = false
        
        // 重置密码表单
        Object.keys(passwordForm).forEach(key => {
          passwordForm[key] = ''
        })
        if (passwordFormRef.value) {
          passwordFormRef.value.resetFields()
        }
      } catch (error) {
        console.error('修改密码失败:', error)
        ElMessage.error('修改密码失败')
      } finally {
        passwordLoading.value = false
      }
    }
    
    onMounted(() => {
      fetchUserDetail()
    })
    
    return {
      formRef,
      passwordFormRef,
      loading,
      passwordLoading,
      form,
      passwordForm,
      rules,
      passwordRules,
      showPasswordDialog,
      userInfo,
      handleUpdate,
      handleChangePassword
    }
  }
}
</script>

<style scoped>
.profile-container {
  width: 100%;
}

.profile-header {
  margin-bottom: 20px;
}

.profile-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  background-color: #f9f9f9;
  border-radius: 8px;
}

.user-info {
  margin-top: 15px;
  text-align: center;
}

.user-info h3 {
  margin: 0 0 5px;
  font-size: 18px;
  color: #303133;
}

.user-info p {
  margin: 0;
  color: #909399;
}

.profile-form {
  max-width: 500px;
}

@media (max-width: 768px) {
  .profile-form {
    max-width: 100%;
    margin-top: 20px;
  }
}
</style>