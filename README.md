<p align="center">
  <img src="./assets/header.svg" alt="Moodflik — share your mood, like it or dislike it" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/">
    <img src="https://readme-typing-svg.demolab.com?font=Nunito&weight=800&size=24&duration=2800&pause=900&color=6D0AC7&center=true&vCenter=true&width=640&lines=Expo+Router+%C2%B7+TypeScript+%C2%B7+Bun;Purple+UI%2C+recreated+screen+by+screen;Green+for+likes.+Red+for+dislikes.;Secure+sessions+%C2%B7+Image+picker+%C2%B7+Push" alt="Typing intro" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-Router-6D0AC7?style=for-the-badge&logo=expo&logoColor=white" alt="Expo Router" />
  <img src="https://img.shields.io/badge/TypeScript-strict-6D0AC7?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Bun-runtime-22C55E?style=for-the-badge&logo=bun&logoColor=white" alt="Bun" />
  <img src="https://img.shields.io/badge/React_Native-mobile-EF4444?style=for-the-badge&logo=react&logoColor=white" alt="React Native" />
</p>

<p align="center">
  <img src="./assets/divider.svg" width="100%" alt="" />
</p>

## 💜 About

**Moodflik Expo** is an Expo Router recreation of the previous purple Moodflik mobile UI.

<p align="center">
  <img src="./assets/mood-meter.svg" width="80%" alt="Animated like / dislike mood meter" />
</p>

### 🎨 Theme

| Swatch | Token | Value | Used for |
| :---: | :--- | :--- | :--- |
| <img src="https://img.shields.io/badge/%20-%20-6D0AC7?style=for-the-badge" alt="" /> | **Purple** | `#6D0AC7` | Brand, primary actions, headers |
| <img src="https://img.shields.io/badge/%20-%20-22C55E?style=for-the-badge" alt="" /> | **Green** | like | Like content |
| <img src="https://img.shields.io/badge/%20-%20-EF4444?style=for-the-badge" alt="" /> | **Red** | dislike | Dislike content |
| <img src="https://img.shields.io/badge/%20-%20-F2F2F2?style=for-the-badge" alt="" /> | **Light gray** | `#F2F2F2` | Surfaces and backgrounds |

**Typography:** Nunito and Lato

<p align="center">
  <img src="./assets/divider.svg" width="100%" alt="" />
</p>

## 🚀 Run

```bash
bun install          # install dependencies
bun run start        # start the Expo dev server
bun x tsc --noEmit   # type-check
bun run lint         # lint
bun x expo-doctor    # check project health
bun test             # run tests
```

<p align="center">
  <img src="./assets/divider.svg" width="100%" alt="" />
</p>

## 🧭 Routes

Routes live in `src/app/`. The dynamic route keeps the reference screen names as URL slugs:

<p align="center">
  <img src="https://img.shields.io/badge/%2Fhome-6D0AC7?style=flat-square" alt="/home" />
  <img src="https://img.shields.io/badge/%2Fcreate--post-22C55E?style=flat-square" alt="/create-post" />
  <img src="https://img.shields.io/badge/%2Fcomments-EF4444?style=flat-square" alt="/comments" />
  <img src="https://img.shields.io/badge/%2Fprofile-6D0AC7?style=flat-square" alt="/profile" />
  <img src="https://img.shields.io/badge/%2Fdirect--message-22C55E?style=flat-square" alt="/direct-message" />
  <img src="https://img.shields.io/badge/%2Fterms--conditions-EF4444?style=flat-square" alt="/terms-conditions" />
</p>

<p align="center">
  <img src="./assets/divider.svg" width="100%" alt="" />
</p>

## 🔌 Data and native integrations

| | Area | Status |
| :---: | :--- | :--- |
| 🟣 | **Data** | Typed mock repositories in `src/services/repositories.ts`. No API or credentials connected yet. |
| 🟢 | **Auth sessions** | Saved with `expo-secure-store` |
| 🟢 | **Image selection** | `expo-image-picker`, with permission handling and local previews |
| 🟣 | **Push notifications** | `src/services/notifications.ts`. Needs a physical device and an Expo Development Build. Remote notifications don't work in Expo Go on Android. |
| 🔴 | **QuickBlox · Giphy · OneSignal · native video** | Not connected yet. Add them behind the existing service interfaces. |

<details>
<summary><b>⚠️ Native configuration rule</b></summary>
<br />

Set up native behavior with app config and plugins. **Don't edit the generated `ios/` or `android/` folders.**

</details>

<br />

<p align="center">
  <img src="./assets/footer.svg" width="100%" alt="" />
</p>
