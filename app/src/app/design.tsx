import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { contrast, palettes, type Palette } from '@/design/palettes';
import { fonts } from '@/theme';

/**
 * Vista previa temporal del rediseño (ruta /design): permite comparar las dos
 * paletas y los dos modos de respuesta antes de aplicarlos a la app.
 */
export default function DesignPreview() {
  const [paletteId, setPaletteId] = useState<Palette['id']>(palettes[0].id);
  const p = palettes.find((x) => x.id === paletteId) ?? palettes[0];
  const s = useMemo(() => makeStyles(p), [p]);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
      <View style={s.topbar}>
        <Pressable onPress={() => router.back()} style={s.iconBtn} accessibilityLabel="Volver">
          <Text style={s.iconBtnText}>←</Text>
        </Pressable>
        <Text style={s.topbarTitle}>Vista previa</Text>
        <View style={s.brandMark}>
          <Text style={s.brandMarkText}>V</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.switcherScroll}
        contentContainerStyle={s.switcher}
      >
        {palettes.map((x) => {
          const active = x.id === paletteId;
          return (
            <Pressable
              key={x.id}
              onPress={() => setPaletteId(x.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[s.paletteChip, active && { borderColor: x.primary, backgroundColor: x.primarySoft }]}
            >
              <View style={[s.paletteDot, { backgroundColor: x.primary }]} />
              <Text style={[s.paletteChipText, active && { color: x.primaryInk }]}>{x.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={s.content}>
        <View>
          <Text style={s.eyebrow}>PALETA · {p.name.toUpperCase()}</Text>
          <Text style={s.h1}>{p.name}</Text>
          <Text style={s.lead}>{p.description}</Text>
        </View>

        <Section s={s} title="Colores">
          <View style={s.swatches}>
            {(
              [
                ['Fondo', p.background],
                ['Primario', p.primary],
                ['Color texto', p.primaryInk],
                ['Color suave', p.primarySoft],
                ['Texto', p.text],
                ['Texto gris', p.textMuted],
                ['Error', p.wrong],
                ['Error suave', p.wrongSoft],
                ['Acento', p.accent],
                ['Acento texto', p.accentInk],
                ['Logros', p.warm],
                ['Logros texto', p.warmInk],
                ['Info', p.info],
                ['Info texto', p.infoInk],
              ] as const
            ).map(([label, hex]) => (
              <View key={label} style={s.swatch}>
                <View style={[s.swatchColor, { backgroundColor: hex }]} />
                <Text style={s.swatchLabel}>{label}</Text>
                <Text style={s.swatchHex}>{hex}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section s={s} title="Legibilidad" right="mínimo 4,5:1">
          <View style={s.card}>
            {(
              [
                ['Texto del botón principal', p.onPrimary, p.primary],
                ['Texto gris sobre fondo', p.textMuted, p.background],
                ['Color de etiquetas sobre fondo', p.primaryInk, p.background],
                ['Texto de error sobre rojo suave', p.wrongInk, p.wrongSoft],
                ['Texto principal sobre fondo', p.text, p.background],
                ['Texto de acento sobre su fondo', p.accentInk, p.accentSoft],
                ['Texto de logros sobre su fondo', p.warmInk, p.warmSoft],
                ['Texto info sobre su fondo', p.infoInk, p.infoSoft],
              ] as const
            ).map(([label, fg, bg]) => {
              const ratio = contrast(fg, bg);
              const ok = ratio >= 4.5;
              return (
                <View key={label} style={s.contrastRow}>
                  <View style={[s.contrastSample, { backgroundColor: bg }]}>
                    <Text style={[s.contrastSampleText, { color: fg }]}>Aa</Text>
                  </View>
                  <Text style={s.contrastLabel}>{label}</Text>
                  <Text style={[s.contrastValue, ok ? s.ok : s.bad]}>
                    {ok ? '✓' : '✕'} {ratio.toFixed(1).replace('.', ',')}:1
                  </Text>
                </View>
              );
            })}
          </View>
        </Section>

        <Section s={s} title="Botones">
          <View style={s.stack}>
            <PrimaryButton s={s} label="Empezar práctica →" onPress={() => {}} />
            <PrimaryButton s={s} label="Comprobar respuesta" onPress={() => {}} disabled />
            <Pressable style={({ pressed }) => [s.secondaryBtn, pressed && s.pressedScale]}>
              <Text style={s.secondaryBtnText}>Ver ficha completa</Text>
            </Pressable>
            <Pressable style={s.textBtn}>
              <Text style={s.textBtnText}>Volver a Inicio</Text>
            </Pressable>
          </View>
        </Section>

        <Section s={s} title="Estados de una respuesta">
          <View style={s.stack}>
            {(
              [
                ['Normal', 'idle'],
                ['Seleccionada', 'selected'],
                ['Correcta', 'correct'],
                ['Incorrecta', 'wrong'],
                ['Deshabilitada', 'dimmed'],
              ] as const
            ).map(([label, state], i) => (
              <View key={state}>
                <Text style={s.stateLabel}>{label}</Text>
                <Answer s={s} letter={String.fromCharCode(65 + i)} label="Lynx pardinus" state={state} />
              </View>
            ))}
          </View>
        </Section>

        <Section s={s} title="Modo de respuesta" right="pruébalo">
          <AnswerModeDemo s={s} />
        </Section>

        <Section s={s} title="Acentos en uso">
          <View style={s.stack}>
            <View style={s.challengeCard}>
              <View style={s.challengePhoto}>
                <Text style={s.challengeMark}>?</Text>
              </View>
              <View style={s.challengeBody}>
                <View style={s.challengeTag}>
                  <Text style={s.challengeTagText}>✦ RETO DEL DÍA</Text>
                </View>
                <Text style={s.h2}>¿Qué especie será?</Text>
                <Text style={s.muted}>Descúbrela y pon a prueba tu memoria</Text>
                <Text style={s.challengeLink}>Empezar reto →</Text>
              </View>
            </View>

            <View style={s.statsRow}>
              {(
                [
                  ['🔥', '12 días', 'Racha'],
                  ['⭐', '+180', 'XP hoy'],
                  ['🏆', '281', 'Dominadas'],
                ] as const
              ).map(([icon, value, label]) => (
                <View key={label} style={s.statCard}>
                  <View style={s.statIcon}>
                    <Text>{icon}</Text>
                  </View>
                  <Text style={s.statValue}>{value}</Text>
                  <Text style={s.statLabel}>{label}</Text>
                </View>
              ))}
            </View>

            <View style={s.unlockCard}>
              <View style={s.unlockIcon}>
                <Text style={s.reviewIconText}>👑</Text>
              </View>
              <View style={s.flex}>
                <Text style={s.unlockSmall}>NUEVO NIVEL</Text>
                <Text style={s.h3}>Nivel 3 desbloqueado</Text>
                <Text style={s.muted}>Ya puedes completar el epíteto.</Text>
              </View>
            </View>
          </View>
        </Section>

        <Section s={s} title="Tarjetas y chips">
          <View style={s.stack}>
            <View style={s.reviewCard}>
              <View style={s.reviewIcon}>
                <Text style={s.reviewIconText}>🐾</Text>
              </View>
              <View style={s.flex}>
                <Text style={[s.small, { color: p.infoInk }]}>ÚLTIMA SESIÓN</Text>
                <Text style={s.h3}>Cnidarios</Text>
                <Text style={s.muted}>
                  Continúa desde <Text style={s.italic}>Aurelia aurita</Text>
                </Text>
              </View>
              <Text style={s.chevron}>›</Text>
            </View>

            <View style={s.card}>
              <Text style={s.small}>TU PROGRESO</Text>
              <Text style={s.h3}>48% del temario dominado</Text>
              <View style={s.track}>
                <View style={[s.trackFill, { width: '48%' }]} />
              </View>
            </View>

            <View style={s.row}>
              <View style={[s.chip, s.chipAccent]}>
                <Text style={[s.chipText, s.chipAccentText]}>Andalucía</Text>
              </View>
              <View style={s.chip}>
                <Text style={s.chipText}>Aprendiendo</Text>
              </View>
              <View style={[s.chip, s.chipWarm]}>
                <Text style={[s.chipText, s.chipWarmText]}>🔥 12 días</Text>
              </View>
              <View style={[s.chip, s.chipLevel]}>
                <Text style={[s.chipText, s.chipLevelText]}>NIVEL 1</Text>
              </View>
            </View>
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

type Styles = ReturnType<typeof makeStyles>;
type AnswerState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dimmed';

function Section({ s, title, right, children }: { s: Styles; title: string; right?: string; children: ReactNode }) {
  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.h2}>{title}</Text>
        {right && <Text style={s.sectionRight}>{right}</Text>}
      </View>
      {children}
    </View>
  );
}

function PrimaryButton({ s, label, onPress, disabled = false }: { s: Styles; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [s.primaryBtn, pressed && s.primaryBtnPressed, disabled && s.disabled]}
    >
      <Text style={s.primaryBtnText}>{label}</Text>
    </Pressable>
  );
}

function Answer({ s, letter, label, state, onPress }: { s: Styles; letter: string; label: string; state: AnswerState; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: state === 'selected' }}
      style={({ pressed }) => [
        s.answer,
        state === 'selected' && s.answerSelected,
        state === 'correct' && s.answerCorrect,
        state === 'wrong' && s.answerWrong,
        state === 'dimmed' && s.disabled,
        pressed && s.pressedScale,
      ]}
    >
      <View
        style={[
          s.letter,
          state === 'selected' && s.letterSelected,
          state === 'correct' && s.letterCorrect,
          state === 'wrong' && s.letterWrong,
        ]}
      >
        <Text style={[s.letterText, state !== 'idle' && state !== 'dimmed' && s.letterTextOn, state === 'selected' && s.letterTextSelected]}>
          {state === 'correct' ? '✓' : state === 'wrong' ? '✕' : letter}
        </Text>
      </View>
      <Text
        style={[
          s.answerText,
          state === 'correct' && { color: s.ok.color },
          state === 'wrong' && { color: s.bad.color },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const DEMO_OPTIONS = ['Lynx lynx', 'Felis silvestris', 'Lynx pardinus', 'Genetta genetta'];
const DEMO_ANSWER = 'Lynx pardinus';

/** Comparación interactiva: tocar = responder frente a seleccionar + comprobar. */
function AnswerModeDemo({ s }: { s: Styles }) {
  const [mode, setMode] = useState<'tap' | 'check'>('tap');
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const reset = (next?: 'tap' | 'check') => {
    if (next) setMode(next);
    setSelected(null);
    setChecked(false);
  };

  const press = (option: string) => {
    if (checked) return;
    setSelected(option);
    if (mode === 'tap') setChecked(true);
  };

  const stateOf = (option: string): AnswerState => {
    if (!checked) return selected === option ? 'selected' : 'idle';
    if (option === DEMO_ANSWER) return 'correct';
    if (option === selected) return 'wrong';
    return 'dimmed';
  };


  return (
    <View style={s.stack}>
      <Segmented
        s={s}
        options={[
          { key: 'tap', label: 'Tocar = responder' },
          { key: 'check', label: 'Seleccionar + comprobar' },
        ]}
        value={mode}
        onChange={(v) => reset(v as 'tap' | 'check')}
      />
      <Text style={s.muted}>
        {mode === 'tap'
          ? 'Al tocar una opción se corrige al instante. Más rápido, pero un toque accidental cuenta.'
          : 'Primero eliges y luego confirmas. Evita errores de dedo y permite cambiar de idea.'}
      </Text>
      <View style={s.photo}>
        <Text style={s.photoText}>[ foto de la especie ]</Text>
      </View>
      <Text style={s.h3}>¿Qué especie es?</Text>
      {DEMO_OPTIONS.map((option, i) => (
        <Answer
          key={option}
          s={s}
          letter={String.fromCharCode(65 + i)}
          label={option}
          state={stateOf(option)}
          onPress={checked ? undefined : () => press(option)}
        />
      ))}
      {mode === 'check' && !checked ? (
        <PrimaryButton s={s} label="Comprobar respuesta" onPress={() => setChecked(true)} disabled={!selected} />
      ) : checked ? (
        <PrimaryButton s={s} label="Repetir demo" onPress={() => reset()} />
      ) : null}
    </View>
  );
}

function Segmented({
  s,
  options,
  value,
  onChange,
}: {
  s: Styles;
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <View style={s.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[s.segment, active && s.segmentActive]}
          >
            <Text style={[s.segmentText, active && s.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function makeStyles(p: Palette) {
  const solidShadow = (y: number, color: string) => ({ boxShadow: `0 ${y}px 0 ${color}` });
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.background },
    flex: { flex: 1 },
    row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    stack: { gap: 12 },

    topbar: {
      height: 60,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    topbarTitle: { fontFamily: fonts.title, fontSize: 18, color: p.text },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 2,
      borderColor: p.border,
      backgroundColor: p.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...solidShadow(3, p.shadow),
    },
    iconBtnText: { fontFamily: fonts.bodyBold, fontSize: 20, color: p.text },
    brandMark: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: p.primary,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-4deg' }],
      ...solidShadow(4, p.primaryShadow),
    },
    brandMarkText: { fontFamily: fonts.titleBold, fontSize: 19, color: p.onPrimary },

    switcherScroll: { flexGrow: 0 },
    switcher: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
    paletteChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: p.border,
      backgroundColor: p.surface,
    },
    paletteDot: { width: 18, height: 18, borderRadius: 9 },
    paletteChipText: { fontFamily: fonts.bodyBold, fontSize: 14, color: p.textMuted },
    content: { padding: 16, paddingBottom: 48, gap: 28 },

    eyebrow: { fontFamily: fonts.black, fontSize: 13, letterSpacing: 0.8, color: p.primaryInk },
    h1: { fontFamily: fonts.title, fontSize: 28, lineHeight: 32, color: p.text, marginTop: 4 },
    h2: { fontFamily: fonts.title, fontSize: 20, color: p.text },
    h3: { fontFamily: fonts.title, fontSize: 17, color: p.text },
    lead: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: p.textMuted, marginTop: 6 },
    muted: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: p.textMuted },
    small: { fontFamily: fonts.black, fontSize: 12, letterSpacing: 0.6, color: p.primaryInk },
    italic: { fontFamily: fonts.italic },

    section: { gap: 12 },
    sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    sectionRight: { fontFamily: fonts.bodyBold, fontSize: 13, color: p.textMuted },

    swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    swatch: { width: '22.5%', gap: 2 },
    swatchColor: { height: 52, borderRadius: 14, borderWidth: 2, borderColor: p.border },
    swatchLabel: { fontFamily: fonts.bodyBold, fontSize: 12, color: p.text },
    swatchHex: { fontFamily: fonts.body, fontSize: 12, color: p.textMuted },

    card: {
      padding: 14,
      gap: 8,
      borderRadius: 22,
      borderWidth: 2,
      borderColor: p.border,
      backgroundColor: p.surface,
      ...solidShadow(5, p.shadow),
    },
    contrastRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
    contrastSample: {
      width: 44,
      height: 36,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: p.border,
    },
    contrastSampleText: { fontFamily: fonts.bodyBold, fontSize: 16 },
    contrastLabel: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: p.text },
    contrastValue: { fontFamily: fonts.black, fontSize: 14 },
    ok: { color: p.correct },
    bad: { color: p.wrongInk },

    primaryBtn: {
      minHeight: 56,
      borderRadius: 19,
      paddingHorizontal: 20,
      backgroundColor: p.primary,
      alignItems: 'center',
      justifyContent: 'center',
      ...solidShadow(5, p.primaryShadow),
    },
    primaryBtnPressed: { transform: [{ translateY: 3 }], ...solidShadow(2, p.primaryShadow) },
    primaryBtnText: { fontFamily: fonts.black, fontSize: 17, color: p.onPrimary },
    secondaryBtn: {
      minHeight: 54,
      borderRadius: 19,
      borderWidth: 2,
      borderColor: p.primaryBorder,
      backgroundColor: p.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: { fontFamily: fonts.black, fontSize: 17, color: p.primaryInk },
    textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    textBtnText: { fontFamily: fonts.bodyBold, fontSize: 16, color: p.textMuted },
    disabled: { opacity: 0.45 },
    pressedScale: { transform: [{ scale: 0.975 }] },

    stateLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: p.textMuted, marginBottom: 6 },
    answer: {
      minHeight: 58,
      paddingHorizontal: 12,
      paddingVertical: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderRadius: 19,
      borderWidth: 2,
      borderColor: p.border,
      backgroundColor: p.surface,
      ...solidShadow(4, p.shadow),
    },
    // Seleccionada: sin relleno, solo borde y letra; el color llega al comprobar.
    answerSelected: {
      borderColor: p.primaryInk,
      backgroundColor: p.surface,
      ...solidShadow(4, p.primaryBorder),
    },
    answerCorrect: { borderColor: p.correctBorder, backgroundColor: p.correctSoft },
    answerWrong: { borderColor: p.wrongBorder, backgroundColor: p.wrongSoft },
    letter: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: p.neutralSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    letterSelected: { backgroundColor: p.primary },
    letterCorrect: { backgroundColor: p.correct },
    letterWrong: { backgroundColor: p.wrong },
    letterText: { fontFamily: fonts.black, fontSize: 15, color: p.textMuted },
    letterTextOn: { fontFamily: fonts.black, fontSize: 15, color: '#FFFFFF' },
    letterTextSelected: { color: p.onPrimary },
    answerText: { flex: 1, fontFamily: fonts.italic, fontSize: 17, color: p.text },

    photo: {
      height: 180,
      borderRadius: 27,
      borderWidth: 3,
      borderColor: p.surface,
      backgroundColor: p.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      ...solidShadow(6, p.shadow),
    },
    photoText: { fontFamily: fonts.bodyBold, fontSize: 14, color: p.textMuted },

    reviewCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 23,
      borderWidth: 2,
      borderColor: p.infoBorder,
      backgroundColor: p.infoSoft,
      ...solidShadow(5, p.infoBorder),
    },
    reviewIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: p.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reviewIconText: { fontSize: 22 },
    chevron: { fontFamily: fonts.bodyBold, fontSize: 26, color: p.textMuted },
    track: { height: 9, borderRadius: 9, backgroundColor: '#E9ECE7', overflow: 'hidden', marginTop: 4 },
    trackFill: { height: '100%', borderRadius: 9, backgroundColor: p.primary },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: p.primaryBorder,
      backgroundColor: p.primarySoft,
    },
    chipText: { fontFamily: fonts.black, fontSize: 13, color: p.primaryInk },
    chipLevel: { borderColor: p.border, backgroundColor: p.neutralSoft },
    chipAccent: { borderColor: p.accentBorder, backgroundColor: p.accentSoft },
    chipAccentText: { color: p.accentInk },
    chipWarm: { borderColor: p.warmBorder, backgroundColor: p.warmSoft },
    chipWarmText: { color: p.warmInk },

    challengeCard: {
      overflow: 'hidden',
      borderRadius: 28,
      borderWidth: 3,
      borderColor: p.accentBorder,
      backgroundColor: p.accentSoft,
      ...solidShadow(6, p.accentBorder),
    },
    challengePhoto: { height: 130, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center' },
    challengeMark: { fontFamily: fonts.titleBold, fontSize: 56, color: '#FFFFFF' },
    challengeBody: { padding: 16, gap: 4 },
    challengeTag: {
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: p.surface,
      marginBottom: 4,
    },
    challengeTagText: { fontFamily: fonts.black, fontSize: 12, letterSpacing: 0.6, color: p.accentInk },
    challengeLink: { fontFamily: fonts.black, fontSize: 15, color: p.accentInk, marginTop: 6 },

    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: {
      flex: 1,
      padding: 12,
      gap: 2,
      borderRadius: 20,
      borderWidth: 2,
      borderColor: p.border,
      backgroundColor: p.surface,
      ...solidShadow(4, p.shadow),
    },
    statIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: p.warmSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    statValue: { fontFamily: fonts.title, fontSize: 18, color: p.text },
    statLabel: { fontFamily: fonts.body, fontSize: 12, color: p.textMuted },

    unlockCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 23,
      borderWidth: 2,
      borderColor: p.warmBorder,
      backgroundColor: p.warmSoft,
      ...solidShadow(5, p.warmBorder),
    },
    unlockIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: p.warm,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-4deg' }],
    },
    unlockSmall: { fontFamily: fonts.black, fontSize: 12, letterSpacing: 0.6, color: p.warmInk },
    chipLevelText: { color: p.text },

    segmented: {
      flexDirection: 'row',
      padding: 4,
      gap: 4,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: p.border,
      backgroundColor: p.surface,
    },
    segment: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    segmentActive: { backgroundColor: p.primary, ...solidShadow(3, p.primaryShadow) },
    segmentText: { fontFamily: fonts.bodyBold, fontSize: 14, color: p.textMuted, textAlign: 'center' },
    segmentTextActive: { color: p.onPrimary },
  });
}
