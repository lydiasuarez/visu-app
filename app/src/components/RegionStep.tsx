import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { type Catalog, toggleRegion } from '@/core';
import { colors, font, fonts, lineHeight, overline, radius, spacing } from '@/theme';

import { Announcer } from './Announcer';
import { Button } from './Button';
import { heading } from './heading';
import { photoSource } from './imageSource';
import { IntroLayout, MapArt } from './IntroLayout';
import { RegionPicker } from './RegionPicker';

// Fotos de especies del catálogo para las primeras pantallas.
const PHOTOS = ['img-f221372c94fc', 'img-110d9b3ae797'] as const;

const SLIDES = [
  {
    eyebrow: 'Tu plaza empieza aquí',
    title: ['Domina el ', 'visu', ', especie a especie'],
    lead: 'Entrena el reconocimiento visual como te lo encontrarás en el examen: una foto y un nombre exacto.',
  },
  {
    eyebrow: 'Aprendizaje progresivo',
    title: ['De reconocer a ', 'recordar', ''],
    lead: 'Avanza por 4 niveles: elige entre opciones, completa el epíteto y escribe el binomio sin ayuda.',
  },
  {
    eyebrow: 'Personaliza tu temario',
    title: ['¿Dónde te ', 'presentas?', ''],
    lead: 'Adaptaremos las especies y los repasos al temario oficial de tu comunidad.',
  },
] as const;

const QUESTION = '¿Dónde te presentas?';

const DOT = 8;
const DOT_ACTIVE = 28;

/**
 * Bienvenida del diseño (tres pasos) y elección de comunidades. Al cambiar de
 * comunidad (`onCancel`), solo se muestra el último paso y se puede cancelar.
 */
export function RegionStep(props: {
  catalog: Catalog;
  initial: string[];
  onDone: (ids: string[]) => void;
  onCancel?: () => void;
}) {
  const { catalog, onCancel } = props;
  const last = SLIDES.length - 1;
  const [page, setPage] = useState(onCancel ? last : 0);
  const [selected, setSelected] = useState(props.initial);
  const toggle = (id: string) => setSelected((ids) => toggleRegion(catalog, ids, id));
  const slide = SLIDES[page];
  const choosing = page === last;

  // Atrás en Android: cancela el cambio o vuelve al paso anterior, sin salir de la app.
  useEffect(() => {
    const back = onCancel ?? (page > 0 ? () => setPage(page - 1) : undefined);
    if (!back) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [onCancel, page]);

  return (
    <IntroLayout
      scrollKey={page}
      onClose={onCancel}
      art={
        choosing ? (
          <MapArt />
        ) : (
          <Image
            source={photoSource(PHOTOS[page])}
            style={styles.photo}
            contentFit="cover"
            accessible={false}
          />
        )
      }
      footer={
        <Button
          label={choosing ? 'Empezar a estudiar' : 'Continuar'}
          onPress={() => (choosing ? props.onDone(selected) : setPage(page + 1))}
          disabled={choosing && selected.length === 0}
        />
      }
    >
      {!onCancel && (
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={`Paso ${page + 1} de ${SLIDES.length}`}
          role="img"
        >
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
          ))}
        </View>
      )}
      <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
      <Text style={styles.introTitle} {...heading(1)}>
        {slide.title[0]}
        <Text style={styles.introHighlight}>{slide.title[1]}</Text>
        {slide.title[2]}
      </Text>
      <Text style={styles.introLead}>{slide.lead}</Text>
      {choosing && (
        <RegionPicker
          label={QUESTION}
          regions={catalog.regions}
          selectedIds={selected}
          onToggle={toggle}
        />
      )}
      {/* El botón no cambia de sitio: se anuncia el paso nuevo al lector de pantalla. */}
      <Announcer
        message={page > 0 && !onCancel ? `Paso ${page + 1}. ${slide.title.join('')}` : ''}
      />
    </IntroLayout>
  );
}

const styles = StyleSheet.create({
  photo: { flex: 1 },
  dots: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', height: spacing.xl },
  dot: { width: DOT, height: DOT, borderRadius: radius.pill, backgroundColor: colors.border },
  dotOn: { width: DOT_ACTIVE, backgroundColor: colors.primary },
  eyebrow: { ...overline, fontFamily: fonts.black, color: colors.primaryInk },
  introTitle: {
    fontFamily: fonts.titleBold,
    fontSize: font.display,
    lineHeight: lineHeight.display,
    color: colors.text,
    textAlign: 'center',
  },
  introHighlight: { color: colors.primaryInk },
  introLead: {
    fontFamily: fonts.body,
    fontSize: font.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
