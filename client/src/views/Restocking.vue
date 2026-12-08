<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <div v-if="loading && isInitialLoad" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error && isInitialLoad" class="error">{{ error }}</div>
    <div v-else>
      <div class="card">
        <div class="budget-row">
          <label for="budget-slider" class="budget-label">{{ t('restocking.budgetLabel') }}</label>
          <input
            id="budget-slider"
            type="range"
            min="0"
            max="50000"
            step="500"
            v-model.number="budget"
            class="budget-slider"
          />
          <span class="budget-value">{{ currencySymbol }}{{ budget.toLocaleString() }}</span>
        </div>
      </div>

      <div v-if="orderSuccessMessage" class="success-banner">{{ orderSuccessMessage }}</div>
      <div v-if="orderErrorMessage" class="error">{{ orderErrorMessage }}</div>
      <div v-if="error && !isInitialLoad" class="error">{{ error }}</div>

      <div class="stats-grid" :class="{ 'is-loading': loading }">
        <div class="stat-card info">
          <div class="stat-label">{{ t('restocking.totalCost') }}</div>
          <div class="stat-value">{{ currencySymbol }}{{ (recommendationsData.total_cost || 0).toLocaleString() }}</div>
        </div>
        <div class="stat-card success">
          <div class="stat-label">{{ t('restocking.remainingBudget') }}</div>
          <div class="stat-value">{{ currencySymbol }}{{ (recommendationsData.remaining_budget || 0).toLocaleString() }}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.recommended') }}</h3>
          <span v-if="loading" class="inline-loading">{{ t('common.loading') }}</span>
          <button
            v-if="recommendations.length > 0"
            class="place-order-btn"
            :disabled="submitting"
            @click="placeOrder"
          >
            {{ submitting ? t('restocking.placingOrder') : t('restocking.placeOrder') }}
          </button>
        </div>

        <div v-if="recommendations.length === 0" class="no-recommendations" :class="{ 'is-loading': loading }">
          {{ t('restocking.noRecommendations') }}
        </div>
        <div v-else class="table-container" :class="{ 'is-loading': loading }">
          <table>
            <thead>
              <tr>
                <th>{{ t('restocking.table.sku') }}</th>
                <th>{{ t('restocking.table.itemName') }}</th>
                <th>{{ t('restocking.table.trend') }}</th>
                <th>{{ t('restocking.table.quantity') }}</th>
                <th>{{ t('restocking.table.unitCost') }}</th>
                <th>{{ t('restocking.table.lineTotal') }}</th>
                <th>{{ t('restocking.table.leadTime') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in recommendations" :key="item.item_sku">
                <td><strong>{{ item.item_sku }}</strong></td>
                <td>{{ item.item_name }}</td>
                <td>
                  <span :class="['badge', item.trend]">
                    {{ t('trends.' + item.trend) }}
                  </span>
                </td>
                <td>{{ item.quantity }}</td>
                <td>{{ currencySymbol }}{{ item.unit_cost.toLocaleString() }}</td>
                <td><strong>{{ currencySymbol }}{{ item.line_total.toLocaleString() }}</strong></td>
                <td>{{ t('restocking.days', { count: item.lead_time_days }) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'

export default {
  name: 'Restocking',
  setup() {
    const { t, currentCurrency } = useI18n()

    const currencySymbol = computed(() => {
      return currentCurrency.value === 'JPY' ? '¥' : '$'
    })

    const loading = ref(true)
    const isInitialLoad = ref(true)
    const error = ref(null)
    const budget = ref(10000)
    const recommendationsData = ref({ recommendations: [], budget: 0, total_cost: 0, remaining_budget: 0 })
    const submitting = ref(false)
    const orderSuccessMessage = ref(null)
    const orderErrorMessage = ref(null)

    const recommendations = computed(() => recommendationsData.value.recommendations || [])

    const loadRecommendations = async () => {
      try {
        loading.value = true
        error.value = null
        recommendationsData.value = await api.getRestockingRecommendations(budget.value)
      } catch (err) {
        error.value = 'Failed to load restocking recommendations: ' + err.message
      } finally {
        loading.value = false
        isInitialLoad.value = false
      }
    }

    watch(budget, () => {
      orderSuccessMessage.value = null
      orderErrorMessage.value = null
      loadRecommendations()
    })

    const placeOrder = async () => {
      submitting.value = true
      orderSuccessMessage.value = null
      orderErrorMessage.value = null
      try {
        await api.createRestockingOrder({
          budget: budget.value,
          items: recommendations.value.map(r => ({
            item_sku: r.item_sku,
            item_name: r.item_name,
            quantity: r.quantity,
            unit_cost: r.unit_cost,
            lead_time_days: r.lead_time_days
          }))
        })
        orderSuccessMessage.value = t('restocking.orderSuccess')
      } catch (err) {
        orderErrorMessage.value = t('restocking.orderError')
        console.error(err)
      } finally {
        submitting.value = false
      }
    }

    onMounted(loadRecommendations)

    return {
      t,
      loading,
      isInitialLoad,
      error,
      budget,
      recommendationsData,
      recommendations,
      submitting,
      orderSuccessMessage,
      orderErrorMessage,
      currencySymbol,
      placeOrder
    }
  }
}
</script>

<style scoped>
.budget-row {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.budget-label {
  font-weight: 600;
  color: var(--text-3);
  font-size: 0.875rem;
  white-space: nowrap;
}

.budget-slider {
  flex: 1;
  accent-color: var(--accent);
}

.budget-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-strong);
  min-width: 100px;
  text-align: right;
}

.place-order-btn {
  background: var(--accent-grad);
  color: var(--accent-text);
  color: var(--accent-text);
  border: none;
  padding: 0.5rem 1.25rem;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}

.place-order-btn:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.place-order-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.no-recommendations {
  padding: 2rem;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.938rem;
}

.success-banner {
  background: var(--success-bg);
  border: 1px solid var(--c-success);
  color: var(--c-success);
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
  font-size: 0.938rem;
}

.inline-loading {
  font-size: 0.813rem;
  color: var(--text-muted);
  font-weight: 500;
}

.stats-grid.is-loading,
.table-container.is-loading,
.no-recommendations.is-loading {
  opacity: 0.5;
  transition: opacity 0.15s ease;
}
</style>
