// cms/src/integrations/travelpayouts/core/provider-registry.ts

import type { BaseProvider } from '../providers/base-provider';

class ProviderRegistry {
  private providers: Map<string, BaseProvider> = new Map();

  /**
   * Зарегистрировать провайдера
   */
  register(name: string, provider: BaseProvider): void {
    if (this.providers.has(name)) {
      console.warn(`[ProviderRegistry] Provider ${name} already registered, overwriting`);
    }
    this.providers.set(name, provider);
    console.log(`[ProviderRegistry] Registered provider: ${name}`);
  }

  /**
   * Получить провайдера по имени
   */
  get(name: string): BaseProvider | undefined {
    return this.providers.get(name);
  }

  /**
   * Проверить, зарегистрирован ли провайдер
   */
  has(name: string): boolean {
    return this.providers.has(name);
  }

  /**
   * Получить список всех провайдеров
   */
  list(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Удалить провайдера
   */
  unregister(name: string): boolean {
    return this.providers.delete(name);
  }
}

export const providerRegistry = new ProviderRegistry();
