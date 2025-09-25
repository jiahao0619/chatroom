import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  isMobile: boolean;
  showUserList: boolean;
  emojiPickerOpen: boolean;
  showSettings: boolean;
}

const initialState: UiState = {
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  sidebarOpen: true,
  isMobile: window.innerWidth < 768,
  showUserList: false,
  emojiPickerOpen: false,
  showSettings: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', state.theme);
      if (state.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload;
      localStorage.setItem('theme', state.theme);
      if (state.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    setIsMobile: (state, action: PayloadAction<boolean>) => {
      state.isMobile = action.payload;
    },
    toggleUserList: (state) => {
      state.showUserList = !state.showUserList;
    },
    setShowUserList: (state, action: PayloadAction<boolean>) => {
      state.showUserList = action.payload;
    },
    toggleEmojiPicker: (state) => {
      state.emojiPickerOpen = !state.emojiPickerOpen;
    },
    setEmojiPickerOpen: (state, action: PayloadAction<boolean>) => {
      state.emojiPickerOpen = action.payload;
    },
    toggleSettings: (state) => {
      state.showSettings = !state.showSettings;
    },
    setShowSettings: (state, action: PayloadAction<boolean>) => {
      state.showSettings = action.payload;
    },
  },
});

export const {
  toggleTheme,
  setTheme,
  toggleSidebar,
  setSidebarOpen,
  setIsMobile,
  toggleUserList,
  setShowUserList,
  toggleEmojiPicker,
  setEmojiPickerOpen,
  toggleSettings,
  setShowSettings,
} = uiSlice.actions;

export default uiSlice.reducer;