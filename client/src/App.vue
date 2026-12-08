<template>
  <div class="app">
    <header class="top-nav">
      <div class="nav-container">
        <div class="logo">
          <h1>{{ t("nav.companyName") }}</h1>
          <span class="subtitle">{{ t("nav.subtitle") }}</span>
        </div>
        <nav class="nav-tabs">
          <router-link to="/" :class="{ active: $route.path === '/' }">
            {{ t("nav.overview") }}
          </router-link>
          <router-link
            to="/inventory"
            :class="{ active: $route.path === '/inventory' }"
          >
            {{ t("nav.inventory") }}
          </router-link>
          <router-link
            to="/orders"
            :class="{ active: $route.path === '/orders' }"
          >
            {{ t("nav.orders") }}
          </router-link>
          <router-link
            to="/restocking"
            :class="{ active: $route.path === '/restocking' }"
          >
            {{ t("nav.restocking") }}
          </router-link>
          <router-link
            to="/spending"
            :class="{ active: $route.path === '/spending' }"
          >
            {{ t("nav.finance") }}
          </router-link>
          <router-link
            to="/demand"
            :class="{ active: $route.path === '/demand' }"
          >
            {{ t("nav.demandForecast") }}
          </router-link>
          <router-link
            to="/reports"
            :class="{ active: $route.path === '/reports' }"
          >
            {{ t("nav.reports") }}
          </router-link>
        </nav>
        <LanguageSwitcher />
        <button
          type="button"
          class="theme-toggle"
          :aria-pressed="theme === 'dark'"
          @click="toggleTheme"
        >
          {{ theme === "dark" ? t("nav.lightMode") : t("nav.darkMode") }}
        </button>
        <ProfileMenu
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
      </div>
    </header>
    <FilterBar />
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, computed } from "vue";
import { api } from "./api";
import { useAuth } from "./composables/useAuth";
import { useI18n } from "./composables/useI18n";
import { useTheme } from "./composables/useTheme";
import FilterBar from "./components/FilterBar.vue";
import ProfileMenu from "./components/ProfileMenu.vue";
import ProfileDetailsModal from "./components/ProfileDetailsModal.vue";
import TasksModal from "./components/TasksModal.vue";
import LanguageSwitcher from "./components/LanguageSwitcher.vue";

export default {
  name: "App",
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher,
  },
  setup() {
    const { currentUser } = useAuth();
    const { t } = useI18n();
    const { theme, toggleTheme } = useTheme();
    const showProfileDetails = ref(false);
    const showTasks = ref(false);
    const apiTasks = ref([]);

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value];
    });

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks();
      } catch (err) {
        console.error("Failed to load tasks:", err);
      }
    };

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData);
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask);
      } catch (err) {
        console.error("Failed to add task:", err);
      }
    };

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some((t) => t.id === taskId);

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(
            (t) => t.id === taskId,
          );
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1);
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId);
          apiTasks.value = apiTasks.value.filter((t) => t.id !== taskId);
        }
      } catch (err) {
        console.error("Failed to delete task:", err);
      }
    };

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find((t) => t.id === taskId);

        if (mockTask) {
          // Toggle mock task status
          mockTask.status =
            mockTask.status === "pending" ? "completed" : "pending";
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId);
          const index = apiTasks.value.findIndex((t) => t.id === taskId);
          if (index !== -1) {
            apiTasks.value[index] = updatedTask;
          }
        }
      } catch (err) {
        console.error("Failed to toggle task:", err);
      }
    };

    onMounted(loadTasks);

    return {
      t,
      theme,
      toggleTheme,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask,
    };
  },
};
</script>

<style>
:root {
  /* Spacing scale */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.5rem;
  --space-6: 2rem;
  --radius-sm: 8px;
  --radius: 14px;
  --radius-lg: 20px;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dur: 0.25s;

  /* Light palette (secondary) */
  color-scheme: light;
  --text-strong: #0b1226;
  --text: #1e293b;
  --text-2: #334155;
  --text-3: #475569;
  --text-muted: #5b6b82;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --bg-subtle: #f1f5f9;
  --bg-alt: #f8fafc;
  --surface: #ffffff;
  --surface-2: #f8fafc;
  --accent: #c2410c;
  --accent-grad: linear-gradient(135deg, #f97316 0%, #ea580c 55%, #dc2626 100%);
  --accent-text: #ffffff;
  --accent-soft: #fff1e6;
  --page-bg: linear-gradient(180deg, #f8fafc, #eef2f7);
  --shadow-1: 0 1px 2px rgba(15, 23, 42, 0.06), 0 4px 12px rgba(15, 23, 42, 0.05);
  --shadow-2: 0 2px 4px rgba(15, 23, 42, 0.08), 0 14px 32px rgba(15, 23, 42, 0.12);
  --c-success: #059669;
  --c-info: #2563eb;
  --c-warning: #b45309;
  --c-danger: #dc2626;
  --success-bg: #d1fae5;
  --info-bg: #dbeafe;
  --warning-bg: #fef3c7;
  --danger-bg: #fee2e2;
  --nav-bg: rgba(255, 255, 255, 0.85);
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --text-strong: #ffffff;
  --text: #e6ebf5;
  --text-2: #cdd6e6;
  --text-3: #b4c0d6;
  --text-muted: #9aa8c2;
  --border: #22305a;
  --border-strong: #324476;
  --bg-subtle: #1a2749;
  --bg-alt: #0a1128;
  --surface: #111b3a;
  --surface-2: #162247;
  --accent: #fb923c;
  --accent-grad: linear-gradient(135deg, #fdba74 0%, #fb923c 40%, #f97316 100%);
  --accent-text: #1a0d02;
  --accent-soft: rgba(249, 115, 22, 0.14);
  --page-bg:
    radial-gradient(900px 500px at 85% -10%, rgba(249, 115, 22, 0.16), transparent 60%),
    radial-gradient(800px 500px at -10% 10%, rgba(59, 90, 200, 0.2), transparent 60%),
    linear-gradient(180deg, #0a1128, #070d20);
  --shadow-1: 0 1px 0 rgba(255, 255, 255, 0.04) inset, 0 8px 24px rgba(2, 6, 23, 0.45);
  --shadow-2: 0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 18px 40px rgba(2, 6, 23, 0.6);
  --c-success: #34d399;
  --c-info: #60a5fa;
  --c-warning: #fbbf24;
  --c-danger: #f87171;
  --success-bg: rgba(52, 211, 153, 0.15);
  --info-bg: rgba(96, 165, 250, 0.16);
  --warning-bg: rgba(251, 191, 36, 0.15);
  --danger-bg: rgba(248, 113, 113, 0.16);
  --nav-bg: rgba(10, 17, 40, 0.8);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    Oxygen, Ubuntu, Cantarell, sans-serif;
  background: var(--bg-alt);
  background-image: var(--page-bg);
  background-attachment: fixed;
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Motion */
@keyframes rise-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
.page-enter-active, .page-leave-active {
  transition: opacity 0.22s var(--ease), transform 0.22s var(--ease);
}
.page-enter-from { opacity: 0; transform: translateY(10px); }
.page-leave-to { opacity: 0; transform: translateY(-6px); }

.stat-card, .card { animation: rise-in 0.5s var(--ease) both; }
.stats-grid > :nth-child(2) { animation-delay: 0.05s; }
.stats-grid > :nth-child(3) { animation-delay: 0.1s; }
.stats-grid > :nth-child(4) { animation-delay: 0.15s; }
.stats-grid > :nth-child(5) { animation-delay: 0.2s; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}

.theme-toggle {
  margin-right: 1rem;
  padding: 0.5rem 0.875rem;
  font-size: 0.813rem;
  font-weight: 600;
  color: var(--text-2);
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform var(--dur) var(--ease), border-color var(--dur);
}
.theme-toggle:hover {
  border-color: var(--accent);
  transform: translateY(-1px);
}

.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.top-nav {
  background: var(--nav-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-container {
  max-width: 1600px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  padding: 0 2rem;
  height: 72px;
}
.nav-container > .nav-tabs { margin-left: auto; margin-right: 1rem; }
.nav-container > .language-switcher { margin-right: 1rem; }

.logo { display: flex; align-items: baseline; gap: 0.75rem; }
.logo h1 {
  font-size: 1.375rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  background: var(--accent-grad);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.subtitle {
  font-size: 0.813rem;
  color: var(--text-muted);
  padding-left: 0.75rem;
  border-left: 1px solid var(--border-strong);
}

.nav-tabs { display: flex; gap: 0.25rem; }
.nav-tabs a {
  padding: 0.5rem 1rem;
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.906rem;
  border-radius: 999px;
  transition: color var(--dur), background var(--dur), transform var(--dur) var(--ease);
  position: relative;
}
.nav-tabs a:hover {
  color: var(--text-strong);
  background: var(--bg-subtle);
  transform: translateY(-1px);
}
.nav-tabs a.active {
  color: var(--text-strong);
  background: var(--accent-soft);
  box-shadow: inset 0 0 0 1px var(--accent);
}

.main-content {
  flex: 1;
  max-width: 1600px;
  width: 100%;
  margin: 0 auto;
  padding: 2rem;
}

.page-header { margin-bottom: 2rem; animation: rise-in 0.5s var(--ease) both; }
.page-header h2 {
  font-size: clamp(2rem, 3.2vw, 2.75rem);
  font-weight: 800;
  line-height: 1.1;
  color: var(--text-strong);
  margin-bottom: 0.5rem;
  letter-spacing: -0.035em;
}
.page-header p { color: var(--text-muted); font-size: 1rem; }

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
  margin-bottom: 1.75rem;
}

.stat-card {
  background: linear-gradient(160deg, var(--surface-2), var(--surface));
  padding: 1.5rem;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-1);
  transition: transform var(--dur) var(--ease), border-color var(--dur), box-shadow var(--dur);
}
.stat-card:hover {
  transform: translateY(-4px);
  border-color: var(--accent);
  box-shadow: var(--shadow-2);
}
.stat-label {
  color: var(--text-muted);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 0.75rem;
}
.stat-value {
  font-size: clamp(2.25rem, 3.4vw, 3rem);
  font-weight: 800;
  line-height: 1.05;
  color: var(--text-strong);
  letter-spacing: -0.04em;
}
.stat-card.warning .stat-value { color: var(--c-warning); }
.stat-card.success .stat-value { color: var(--c-success); }
.stat-card.danger .stat-value { color: var(--c-danger); }
.stat-card.info .stat-value { color: var(--c-info); }

.card {
  background: linear-gradient(160deg, var(--surface-2), var(--surface));
  border-radius: var(--radius);
  padding: 1.5rem;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-1);
  margin-bottom: 1.5rem;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.875rem;
  border-bottom: 1px solid var(--border);
}
.card-title {
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--text-strong);
  letter-spacing: -0.03em;
}

.table-container { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
thead {
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--border);
}
th {
  text-align: left;
  padding: 0.625rem 0.75rem;
  font-weight: 700;
  color: var(--text-3);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
td {
  padding: 0.625rem 0.75rem;
  border-top: 1px solid var(--border);
  color: var(--text-2);
  font-size: 0.875rem;
}
tbody tr { transition: background-color 0.15s ease; }
tbody tr:hover { background: var(--accent-soft); }

.badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.badge.success, .badge.increasing { background: var(--success-bg); color: var(--c-success); }
.badge.warning, .badge.medium { background: var(--warning-bg); color: var(--c-warning); }
.badge.danger, .badge.decreasing, .badge.high { background: var(--danger-bg); color: var(--c-danger); }
.badge.info, .badge.low { background: var(--info-bg); color: var(--c-info); }
.badge.stable { background: var(--info-bg); color: var(--c-info); }

.loading {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
  font-size: 0.938rem;
  animation: fade-in 0.4s ease both;
}
.error {
  background: var(--danger-bg);
  border: 1px solid var(--c-danger);
  color: var(--text-strong);
  padding: 1rem 1.25rem;
  border-radius: var(--radius-sm);
  margin: 1rem 0;
  font-size: 0.938rem;
}

/* Shared accent button + inputs */
.btn-accent {
  background: var(--accent-grad);
  color: var(--accent-text);
  border: none;
  font-weight: 700;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: transform var(--dur) var(--ease), filter var(--dur), box-shadow var(--dur);
}
.btn-accent:hover { transform: translateY(-2px); filter: brightness(1.06); box-shadow: 0 8px 20px rgba(249, 115, 22, 0.35); }

/* Empty state */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--text-muted);
  animation: fade-in 0.5s ease both;
}
.empty-state svg { width: 120px; height: 90px; }

.error::before,
.no-data::before,
.no-recommendations::before {
  content: "";
  display: block;
  width: 120px;
  height: 90px;
  margin: 0 auto 0.75rem;
  background: no-repeat center / contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23fdba74'/%3E%3Cstop offset='1' stop-color='%23f97316'/%3E%3C/linearGradient%3E%3C/defs%3E%3Ccircle cx='60' cy='45' r='34' fill='%23162247' stroke='%23324476' stroke-width='2'/%3E%3Cpath d='M60 26v24' stroke='url(%23g)' stroke-width='6' stroke-linecap='round'/%3E%3Ccircle cx='60' cy='62' r='4' fill='url(%23g)'/%3E%3C/svg%3E");
}
.no-data::before,
.no-recommendations::before {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23fdba74'/%3E%3Cstop offset='1' stop-color='%23f97316'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cellipse cx='60' cy='80' rx='38' ry='6' fill='%23000' opacity='.25'/%3E%3Cpath d='M20 34l40-18 40 18v34l-40 16-40-16z' fill='%23162247' stroke='%23324476' stroke-width='2' stroke-linejoin='round'/%3E%3Cpath d='M20 34l40 16 40-16M60 50v34' fill='none' stroke='url(%23g)' stroke-width='3' stroke-linejoin='round'/%3E%3Ccircle cx='92' cy='20' r='5' fill='url(%23g)'/%3E%3C/svg%3E");
}
.error { text-align: center; }
.no-data, .no-recommendations { text-align: center; color: var(--text-muted); animation: fade-in 0.5s ease both; }
</style>
