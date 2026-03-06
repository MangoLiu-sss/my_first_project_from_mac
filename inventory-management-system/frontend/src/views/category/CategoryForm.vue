<template>
  <div class="category-form-container">
    <div class="content-card">
      <div class="form-header">
        <h2 class="form-title">{{ isEdit ? '编辑分类' : '添加分类' }}</h2>
        <el-button @click="$router.go(-1)">返回</el-button>
      </div>
      
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        class="category-form"
      >
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" />
        </el-form-item>
        
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入分类描述"
          />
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
import { getCategoryById, createCategory, updateCategory } from '@/api/category'

export default {
  name: 'CategoryForm',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const formRef = ref()
    const loading = ref(false)
    
    // 是否是编辑模式
    const isEdit = computed(() => !!route.params.id)
    
    // 表单数据
    const form = reactive({
      name: '',
      description: ''
    })
    
    // 表单验证规则
    const rules = {
      name: [
        { required: true, message: '请输入分类名称', trigger: 'blur' }
      ]
    }
    
    // 获取分类详情
    const fetchCategory = async () => {
      try {
        const response = await getCategoryById(route.params.id)
        Object.keys(form).forEach(key => {
          if (response[key] !== undefined) {
            form[key] = response[key]
          }
        })
      } catch (error) {
        console.error('获取分类详情失败:', error)
        ElMessage.error('获取分类详情失败')
        router.push('/categories')
      }
    }
    
    // 提交表单
    const handleSubmit = async () => {
      if (!formRef.value) return
      
      try {
        await formRef.value.validate()
        loading.value = true
        
        if (isEdit.value) {
          // 更新分类
          await updateCategory(route.params.id, form)
          ElMessage.success('更新成功')
        } else {
          // 创建分类
          await createCategory(form)
          ElMessage.success('创建成功')
        }
        
        router.push('/categories')
      } catch (error) {
        console.error('保存分类失败:', error)
        ElMessage.error('保存分类失败')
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
        fetchCategory()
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
.category-form-container {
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

.category-form {
  max-width: 600px;
}

@media (max-width: 768px) {
  .form-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .category-form {
    max-width: 100%;
  }
}
</style>