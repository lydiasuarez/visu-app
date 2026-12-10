import { router } from 'expo-router';

/** Abre la cuadrícula (o la lista de grupos) de un tema del atlas. */
export function openTopic(topicId: string) {
  router.push({ pathname: '/recursos/tema/[topicId]', params: { topicId } });
}

/** Abre la ficha de una especie. */
export function openSheet(itemId: string) {
  router.push({ pathname: '/recursos/especie/[itemId]', params: { itemId } });
}
