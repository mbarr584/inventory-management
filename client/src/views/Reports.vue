<template>
  <div class="reports">
    <div class="page-header">
      <h2>{{ t("reports.title") }}</h2>
      <p>{{ t("reports.description") }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t("reports.loading") }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="!ordersCount" class="loading">{{ t("common.noData") }}</div>
    <div v-else>
      <!-- Quarterly Performance -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t("reports.quarterly.title") }}</h3>
        </div>
        <div class="table-container">
          <table class="reports-table">
            <thead>
              <tr>
                <th>{{ t("reports.quarterly.quarter") }}</th>
                <th>{{ t("reports.quarterly.totalOrders") }}</th>
                <th>{{ t("reports.quarterly.totalRevenue") }}</th>
                <th>{{ t("reports.quarterly.avgOrderValue") }}</th>
                <th>{{ t("reports.quarterly.fulfillmentRate") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="q in quarterlyData" :key="q.quarter">
                <td>
                  <strong>{{ q.quarter }}</strong>
                </td>
                <td>{{ q.total_orders }}</td>
                <td>{{ currencySymbol }}{{ formatNumber(q.total_revenue) }}</td>
                <td>
                  {{ currencySymbol }}{{ formatNumber(q.avg_order_value) }}
                </td>
                <td>
                  <span :class="getFulfillmentClass(q.fulfillment_rate)">
                    {{ q.fulfillment_rate }}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Monthly Trends Chart -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t("reports.trend.title") }}</h3>
        </div>
        <div class="chart-container">
          <div class="bar-chart">
            <div
              v-for="month in monthlyData"
              :key="month.month"
              class="bar-wrapper"
            >
              <div class="bar-container">
                <div
                  class="bar"
                  :style="{ height: getBarHeight(month.revenue) + 'px' }"
                  :title="currencySymbol + formatNumber(month.revenue)"
                ></div>
              </div>
              <div class="bar-label">{{ formatMonth(month.month) }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Month-over-Month Comparison -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t("reports.mom.title") }}</h3>
        </div>
        <div class="table-container">
          <table class="reports-table">
            <thead>
              <tr>
                <th>{{ t("reports.mom.month") }}</th>
                <th>{{ t("reports.mom.orders") }}</th>
                <th>{{ t("reports.mom.revenue") }}</th>
                <th>{{ t("reports.mom.change") }}</th>
                <th>{{ t("reports.mom.growthRate") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(month, index) in monthlyData" :key="month.month">
                <td>
                  <strong>{{ formatMonth(month.month) }}</strong>
                </td>
                <td>{{ month.order_count }}</td>
                <td>{{ currencySymbol }}{{ formatNumber(month.revenue) }}</td>
                <td>
                  <span
                    v-if="index > 0"
                    :class="
                      getChangeClass(
                        month.revenue,
                        monthlyData[index - 1].revenue,
                      )
                    "
                  >
                    {{
                      getChangeValue(
                        month.revenue,
                        monthlyData[index - 1].revenue,
                      )
                    }}
                  </span>
                  <span v-else>-</span>
                </td>
                <td>
                  <span
                    v-if="index > 0"
                    :class="
                      getChangeClass(
                        month.revenue,
                        monthlyData[index - 1].revenue,
                      )
                    "
                  >
                    {{
                      getGrowthRate(
                        month.revenue,
                        monthlyData[index - 1].revenue,
                      )
                    }}
                  </span>
                  <span v-else>-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Summary Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">{{ t("reports.stats.totalRevenue") }}</div>
          <div class="stat-value">
            {{ currencySymbol }}{{ formatNumber(totalRevenue) }}
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">
            {{ t("reports.stats.avgMonthlyRevenue") }}
          </div>
          <div class="stat-value">
            {{ currencySymbol }}{{ formatNumber(avgMonthlyRevenue) }}
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t("reports.stats.totalOrders") }}</div>
          <div class="stat-value">{{ totalOrders }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t("reports.stats.bestQuarter") }}</div>
          <div class="stat-value">{{ bestQuarter || "-" }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { api } from "../api";
import { useFilters } from "../composables/useFilters";
import { useI18n } from "../composables/useI18n";

const { t, currentLocale, currentCurrency } = useI18n();
const {
  selectedPeriod,
  selectedLocation,
  selectedCategory,
  selectedStatus,
  getCurrentFilters,
} = useFilters();

const loading = ref(true);
const error = ref(null);
const orders = ref([]);
// Same filters but ignoring Order Status; used only for fulfillment rate
const fulfillmentOrders = ref([]);

const quarterKey = (order) => {
  const d = new Date(order.order_date);
  if (isNaN(d.getTime())) return null;
  return `Q${Math.floor(d.getMonth() / 3) + 1}-${d.getFullYear()}`;
};

const fulfillmentByQuarter = computed(() => {
  const map = {};
  for (const o of fulfillmentOrders.value) {
    const key = quarterKey(o);
    if (!key) continue;
    const q = map[key] || (map[key] = { total: 0, delivered: 0 });
    q.total += 1;
    if (o.status === "Delivered") q.delivered += 1;
  }
  return map;
});

const currencySymbol = computed(() =>
  currentCurrency.value === "JPY" ? "\u00a5" : "$",
);
const numberLocale = computed(() =>
  currentLocale.value === "ja" ? "ja-JP" : "en-US",
);
const ordersCount = computed(() => orders.value.length);

// Orders with a valid date, tagged with YYYY-MM month key
const datedOrders = computed(() => {
  const result = [];
  for (const order of orders.value) {
    const d = new Date(order.order_date);
    if (isNaN(d.getTime())) continue;
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    result.push({
      ...order,
      month,
      quarter: `Q${Math.floor(d.getMonth() / 3) + 1}-${d.getFullYear()}`,
    });
  }
  return result;
});

const quarterlyData = computed(() => {
  const map = {};
  for (const o of datedOrders.value) {
    const q =
      map[o.quarter] ||
      (map[o.quarter] = {
        quarter: o.quarter,
        total_orders: 0,
        total_revenue: 0,
        delivered: 0,
      });
    q.total_orders += 1;
    q.total_revenue += o.total_value || 0;
    if (o.status === "Delivered") q.delivered += 1;
  }
  return Object.values(map)
    .map((q) => ({
      quarter: q.quarter,
      total_orders: q.total_orders,
      total_revenue: q.total_revenue,
      avg_order_value: q.total_orders ? q.total_revenue / q.total_orders : 0,
      fulfillment_rate: (() => {
        const f = fulfillmentByQuarter.value[q.quarter];
        return f && f.total
          ? Math.round((f.delivered / f.total) * 1000) / 10
          : 0;
      })(),
    }))
    .sort((a, b) =>
      a.quarter
        .split("-")
        .reverse()
        .join("-")
        .localeCompare(b.quarter.split("-").reverse().join("-")),
    );
});

const monthlyData = computed(() => {
  const map = {};
  for (const o of datedOrders.value) {
    const m =
      map[o.month] ||
      (map[o.month] = { month: o.month, order_count: 0, revenue: 0 });
    m.order_count += 1;
    m.revenue += o.total_value || 0;
  }
  return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
});

const totalRevenue = computed(() =>
  monthlyData.value.reduce((sum, m) => sum + m.revenue, 0),
);
const avgMonthlyRevenue = computed(() =>
  monthlyData.value.length ? totalRevenue.value / monthlyData.value.length : 0,
);
const totalOrders = computed(() =>
  monthlyData.value.reduce((sum, m) => sum + m.order_count, 0),
);
const bestQuarter = computed(() => {
  let best = "";
  let bestRevenue = 0;
  for (const q of quarterlyData.value) {
    if (q.total_revenue > bestRevenue) {
      bestRevenue = q.total_revenue;
      best = q.quarter;
    }
  }
  return best;
});
const maxRevenue = computed(() =>
  Math.max(0, ...monthlyData.value.map((m) => m.revenue)),
);

const loadData = async () => {
  try {
    loading.value = true;
    error.value = null;
    const filters = getCurrentFilters();
    const [statusOrders, allStatusOrders] = await Promise.all([
      api.getOrders(filters),
      api.getOrders({ ...filters, status: "all" }),
    ]);
    orders.value = statusOrders;
    fulfillmentOrders.value = allStatusOrders;
  } catch (err) {
    error.value = t("reports.loadError");
    console.error("Failed to load reports:", err);
  } finally {
    loading.value = false;
  }
};

const formatNumber = (num) => {
  const n = Number(num);
  if (!Number.isFinite(n)) return "0";
  const jpy = currentCurrency.value === "JPY";
  return n.toLocaleString(numberLocale.value, {
    minimumFractionDigits: jpy ? 0 : 2,
    maximumFractionDigits: jpy ? 0 : 2,
  });
};

const monthKeys = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];
const formatMonth = (monthStr) => {
  const [year, month] = String(monthStr || "").split("-");
  const idx = parseInt(month, 10) - 1;
  if (!year || isNaN(idx) || idx < 0 || idx > 11) return monthStr || "";
  const name = t("months." + monthKeys[idx]);
  return currentLocale.value === "ja" ? `${year}年${name}` : `${name} ${year}`;
};

const getBarHeight = (revenue) =>
  maxRevenue.value === 0 ? 0 : (revenue / maxRevenue.value) * 200;

const getFulfillmentClass = (rate) => {
  if (rate >= 90) return "badge success";
  if (rate >= 75) return "badge warning";
  return "badge danger";
};

const getChangeValue = (current, previous) => {
  const change = current - previous;
  if (change > 0) return "+" + currencySymbol.value + formatNumber(change);
  if (change < 0)
    return "-" + currencySymbol.value + formatNumber(Math.abs(change));
  return currencySymbol.value + formatNumber(0);
};

const getChangeClass = (current, previous) => {
  const change = current - previous;
  if (change > 0) return "positive-change";
  if (change < 0) return "negative-change";
  return "";
};

const getGrowthRate = (current, previous) => {
  if (previous === 0) return t("reports.notAvailable");
  const rate = ((current - previous) / previous) * 100;
  return (rate > 0 ? "+" : "") + rate.toFixed(1) + "%";
};

watch(
  [selectedPeriod, selectedLocation, selectedCategory, selectedStatus],
  loadData,
);
onMounted(loadData);
</script>

<style scoped>
.reports {
  padding: 0;
}

.card {
  background: var(--surface);
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.card-header {
  margin-bottom: 1.5rem;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-strong);
  margin: 0;
}

.reports-table {
  width: 100%;
  border-collapse: collapse;
}

.reports-table th {
  background: var(--bg-alt);
  padding: 0.75rem;
  text-align: left;
  font-weight: 600;
  color: var(--text-muted);
  border-bottom: 2px solid var(--border);
}

.reports-table td {
  padding: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.reports-table tr:hover {
  background: var(--bg-alt);
}

.chart-container {
  padding: 2rem 1rem;
  min-height: 300px;
}

.bar-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 250px;
  gap: 0.5rem;
}

.bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  max-width: 80px;
}

.bar-container {
  height: 200px;
  display: flex;
  align-items: flex-end;
  width: 100%;
}

.bar {
  width: 100%;
  background: linear-gradient(to top, #3b82f6, #60a5fa);
  border-radius: 4px 4px 0 0;
  transition: all 0.3s;
  cursor: pointer;
}

.bar:hover {
  background: linear-gradient(to top, #2563eb, #3b82f6);
}

.bar-label {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--text-muted);
  text-align: center;
  transform: rotate(-45deg);
  white-space: nowrap;
  margin-top: 1.5rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}

.stat-card {
  background: var(--surface);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border-left: 4px solid var(--accent);
}

.stat-label {
  font-size: 0.875rem;
  color: var(--text-muted);
  margin-bottom: 0.5rem;
}

.stat-value {
  font-size: 1.875rem;
  font-weight: 700;
  color: var(--text-strong);
}

.badge {
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
}

.badge.success {
  background: var(--success-bg);
  color: var(--c-success);
}

.badge.warning {
  background: var(--warning-bg);
  color: var(--c-warning);
}

.badge.danger {
  background: var(--danger-bg);
  color: var(--c-danger);
}

.positive-change {
  color: var(--c-success);
  font-weight: 600;
}

.negative-change {
  color: var(--c-danger);
  font-weight: 600;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
}

.error {
  background: var(--danger-bg);
  color: var(--c-danger);
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
}
</style>
