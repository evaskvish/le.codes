// Точка входа приложения «Пёс-контроль» («Чистая сделка»)
import { initAppTheme } from "./theme"
import { homeScreen } from "./screens/home"
import { checkTabScreen } from "./screens/listing"
import { historyTabScreen } from "./screens/history"
import { chatTabScreen } from "./screens/chat"

initAppTheme()

const tabs = UITabs({
  home: {
    label: "Главная",
    icon: assetIcon("lucide:shield-check"),
    screen: homeScreen,
  },
  check: {
    label: "Проверка",
    icon: assetIcon("lucide:clipboard-check"),
    screen: checkTabScreen,
  },
  history: {
    label: "История",
    icon: assetIcon("lucide:history"),
    screen: historyTabScreen,
  },
  chat: {
    label: "Пёс-ИИ",
    icon: assetIcon("lucide:message-circle"),
    screen: chatTabScreen,
  },
})

Router.init(tabs)
