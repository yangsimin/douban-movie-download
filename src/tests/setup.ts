import { vi } from 'vitest'

const localStore: Record<string, unknown> = {}

vi.mock('webextension-polyfill', () => ({
  default: {
    storage: {
      local: {
        get: vi.fn(async (key: string) => ({ [key]: localStore[key] })),
        set: vi.fn(async (payload: Record<string, unknown>) => Object.assign(localStore, payload)),
      },
      onChanged: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
      },
    },
    runtime: {
      openOptionsPage: vi.fn(),
      getURL: (path: string) => path,
    },
  },
}))
