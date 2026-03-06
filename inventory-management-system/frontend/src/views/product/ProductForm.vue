<template>
  <div class="product-form-container">
    <div class="content-card">
      <div class="form-header">
        <h2 class="form-title">{{ isEdit ? '编辑商品' : '添加商品' }}</h2>
        <el-button @click="$router.go(-1)">返回</el-button>
      </div>
      
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        class="product-form"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="商品编码" prop="code">
              <el-input v-model="form.code" placeholder="请输入商品编码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="商品名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入商品名称" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="商品分类" prop="category_id">
              <el-select
                v-model="form.category_id"
                placeholder="请选择商品分类"
                style="width: 100%"
              >
                <el-option
                  v-for="item in categories"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位" prop="unit">
              <el-input v-model="form.unit" placeholder="请输入计量单位" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="进货价" prop="purchase_price">
              <el-input-number
                v-model="form.purchase_price"
                :min="0"
                :precision="2"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="销售价" prop="selling_price">
              <el-input-number
                v-model="form.selling_price"
                :min="0"
                :precision="2"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="库存数量" prop="stock_quantity">
              <el-input-number
                v-model="form.stock_quantity"
                :min="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="预警阈值" prop="stock_alert_threshold">
              <el-input-number
                v-model="form.stock_alert_threshold"
                :min="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio label="启用">启用</el-radio>
            <el-radio label="禁用">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入商品描述"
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
import { getProductById, createProduct, updateProduct } from '@/api/product'
import { getCategories } from '@/api/category'

export default {
  name: 'ProductForm',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const formRef = ref()
    const loading = ref(false)
    const categories = ref([])
    
    // 是否是编辑模式
    const isEdit = computed(() => !!route.params.id)
    
    // 表单数据
    const form = reactive({
      code: '',
      name: '',
      category_id: null,
      purchase_price: 0,
      selling_price: 0,
      stock_quantity: 0,
      stock_alert_threshold: 10,
      unit: '个',
      description: '',
      status: '启用'
    })
    
    // 表单验证规则
    const rules = {
      code: [
        { required: true, message: '请输入商品编码', trigger: 'blur' }
      ],
      name: [
        { required: true, message: '请输入商品名称', trigger: 'blur' }
      ],
      category_id: [
        { required: true, message: '请选择商品分类', trigger: 'change' }
      ],
      purchase_price: [
        { required: true, message: '请输入进货价', trigger: 'blur' }
      ],
      selling_price: [
        { required: true, message: '请输入销售价', trigger: 'blur' }
      ],
      unit: [
        { required: true, message: '请输入单位', trigger: 'blur' }
      ]
    }
    
    // 获取分类列表
    const fetchCategories = async () => {
      try {
        const response = await getCategories()
        categories.value = response
      } catch (error) {
        console.error('获取分类列表失败:', error)
        ElMessage.error('获取分类列表失败')
      }
    }
    
    // 获取商品详情
    const fetchProduct = async () => {
      try {
        const response = await getProductById(route.params.id)
        Object.keys(form).forEach(key => {
          if (response[key] !== undefined) {
            form[key] = response[key]
          }
        })
      } catch (error) {
        console.error('获取商品详情失败:', error)
        ElMessage.error('获取商品详情失败')
        router.push('/products')
      }
    }
    
    // 提交表单
    const handleSubmit = async () => {
      if (!formRef.value) return
      
      try {
        await formRef.value.validate()
        loading.value = true
        
        if (isEdit.value) {
          // 更新商品
          await updateProduct(route.params.id, form)
          ElMessage.success('更新成功')
        } else {
          // 创建商品
          await createProduct(form)
          ElMessage.success('创建成功')
        }
        
        router.push('/products')
      } catch (error) {
        console.error('保存商品失败:', error)
        ElMessage.error('保存商品失败')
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
      fetchCategories()
      if (isEdit.value) {
        fetchProduct()
      }
    })
    
    return {
      formRef,
      loading,
      form,
      rules,
      categories,
      isEdit,
      handleSubmit,
      handleReset
    }
  }
}
</script>

<style scoped>
.product-form-container {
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

.product-form {
  max-width: 800px;
}

@media (max-width: 768px) {
  .form-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .product-form {
    max-width: 100%;
  }
}
</style>