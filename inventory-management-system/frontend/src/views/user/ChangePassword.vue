<template>
  <div class="change-password-container">
    <div class="content-card">
      <div class="form-header">
        <h2 class="form-title">修改密码</h2>
        <el-button @click="$router.go(-1)">返回</el-button>
      </div>
      
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="120px"
        class="password-form"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" disabled />
        </el-form-item>
        
        <el-form-item label="真实姓名" prop="real_name">
          <el-input v-model="form.real_name" disabled />
        </el-form-item>
        
        <el-form-item label="新密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
        
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            placeholder="请确认新密码"
            show-password
          />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="loading">
            修改密码
          </el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button @click="$router.go(-1)">取消</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getUserById, changeUserPassword } from '@/api/user'

export default {
  name: 'ChangePassword',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const formRef = ref()
    const loading = ref(false)
    
    // 表单数据
    const form = reactive({
      username: '',
      real_name: '',
      password: '',
      confirmPassword: ''
    })
    
    // 表单验证规则
    const rules = {
      password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '密码至少6个字符', trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请确认新密码', trigger: 'blur' },
        {
          validator: (rule, value, callback) => {
            if (value !== form.password) {
              callback(new Error('两次输入的密码不一致'))
            } else {
              callback()
            }
          },
          trigger: 'blur'
        }
      ]
    }
    
    // 获取用户详情
    const fetchUser = async () => {
      try {
        const response = await getUserById(route.params.id)
        form.username = response.username
        form.real_name = response.real_name
      } catch (error) {
        console.error('获取用户详情失败:', error)
        ElMessage.error('获取用户详情失败')
        router.push('/users')
      }
    }
    
    // 提交表单
    const handleSubmit = async () => {
      if (!formRef.value) return
      
      try {
        await formRef.value.validate()
        loading.value = true
        
        await changeUserPassword(route.params.id, {
          password: form.password
        })
        
        ElMessage.success('密码修改成功')
        router.push('/users')
      } catch (error) {
        console.error('修改密码失败:', error)
        ElMessage.error(error.response?.data?.message || '修改密码失败')
      } finally {
        loading.value = false
      }
    }
    
    // 重置表单
    const handleReset = () => {
      if (formRef.value) {
        formRef.value.resetFields()
      }
    }
    
    onMounted(() => {
      fetchUser()
    })
    
    return {
      formRef,
      loading,
      form,
      rules,
      handleSubmit,
      handleReset
    }
  }
}
</script>

<style scoped>
.change-password-container {
  width: 100%;
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.form-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.password-form {
  max-width: 600px;
}

@media (max-width: 768px) {
  .form-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .password-form {
    max-width: 100%;
  }
}
</style>