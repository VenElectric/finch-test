import { createMemoryHistory, createRouter } from "vue-router";

import HomeView from "../components/HomeView.vue";
import EmployerView from "../components/EmployerView.vue";
import WaitScreen from "../components/WaitScreen.vue";

const routes = [
  { path: "/", component: HomeView },
  { path: "/employers", component: AboutView },
  { path: "/redirect", component: WaitScreen },
];

export const router = createRouter({
  history: createMemoryHistory(),
  routes,
});
