<template>
  <div class="user-form-container">
    <div class="content-card">
      <div class="form-header">
        <h2 class="form-title">{{ isEdit ? '编辑用户' : '添加用户' }}</h2>
        <el-button @click="$router.go(-1)">返回</el-button>
      </div>
      
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        class="user-form"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" :disabled="isEdit" />
        </el-form-item>
        
        <el-form-item v-if="!isEdit" label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>
        
        <el-form-item label="真实姓名" prop="real_name">
          <el-input v-model="form.real_name" placeholder="请输入真实姓名" />
        </el-form-item>
        
        <el-form-item label="角色" prop="role">
          <el-select
            v-model="form.role"
            placeholder="请选择角色"
            style="width: 100%"
          >
            <el-option label="管理员" value="管理员" />
            <el-option label="普通用户" value="普通用户" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入电话号码" />
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱地址" />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="loading">
            {{ isEdit ? '更新' : '保存' }}
          </el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button @click="$router.go(-1)">取消</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getUserById, createUser, updateUser } from '@/api/user'

export default {
  name: 'UserForm',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const formRef = ref()
    const loading = ref(false)
    
    // 是否是编辑模式
    const isEdit = computed(() => !!route.params.id)
    
    // 表单数据
    const form = reactive({
      username: '',
      password: '',
      real_name: '',
      role: '普通用户',
      phone: '',
      email: ''
    })
    
    // 表单验证规则
    const rules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 3, message: '用户名至少3个字符', trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, message: '密码至少6个字符', trigger: 'blur' }
      ],
      real_name: [
        { required: true, message: '请输入真实姓名', trigger: 'blur' }
      ],
      role: [
        { required: true, message: '请选择角色', trigger: 'change' }
      ]
    }
    
    // 获取用户详情
    const fetchUser = async () => {
      try {
        const response = await getUserById(route.params.id)
        Object.keys(form).forEach(key => {
          if (response[key] !== undefined) {
            form[key] = response[key]
          }
        })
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
        
        if (isEdit.value) {
          // 更新用户
          const { password, ...updateData } = form
          await updateUser(route.params.id, updateData)
          ElMessage.success('更新成功')
        } else {
          // 创建用户
          await createUser(form)
          ElMessage.success('创建成功')
        }
        
        router.push('/users')
      } catch (error) {
        console.error('保存用户失败:', error)
        ElMessage.error('保存用户失败')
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
      if (isEdit.value) {
        fetchUser()
      }
    })
    
    return {
      formRef,
      loading,
      form,
      rules,
      isEdit,
      handleSubmit,
      handleReset
    }
  }
}
</script>

<style scoped>
.user-form-container {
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

.user-form {
  max-width: 600px;
}

@media (max-width: 768px) {
  .form-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .user-form {
    max-width: 100%;
  }
}
</style>