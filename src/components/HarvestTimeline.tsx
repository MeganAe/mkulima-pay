import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FONTS, useAppTheme } from '../theme/tokens';
import { HarvestScheduleItem } from '../types';

interface HarvestTimelineProps {
  schedule: HarvestScheduleItem[];
  harvestPeakLabel: string;
}

export function HarvestTimeline({ schedule, harvestPeakLabel }: HarvestTimelineProps) {
  const { colors, scale } = useAppTheme();

  return (
    <View style={styles.list}>
      {schedule.map((item, idx) => {
        const isLast = idx === schedule.length - 1;
        return (
          <View key={item.installmentNumber} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.node,
                  {
                    backgroundColor: item.isHarvestPeak ? colors.gold : colors.primary,
                    borderColor: item.isHarvestPeak ? colors.goldSubtle : colors.primarySubtle,
                  },
                ]}
              />
              {!isLast && (
                <View
                  style={[
                    styles.line,
                    { backgroundColor: colors.border },
                  ]}
                />
              )}
            </View>

            <View
              style={[
                styles.itemContent,
                {
                  backgroundColor: item.isHarvestPeak ? colors.goldSubtle : colors.cardSecondary,
                  borderColor: item.isHarvestPeak ? colors.gold : colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.itemHeader}>
                <Text
                  style={[
                    styles.monthText,
                    { color: colors.text, fontSize: Math.round(14.5 * scale) },
                  ]}
                >
                  {item.monthLabel} · #{item.installmentNumber}
                </Text>
                <Text
                  style={[
                    styles.amountText,
                    {
                      color: item.isHarvestPeak ? colors.gold : colors.primary,
                      fontSize: Math.round(15 * scale),
                    },
                  ]}
                >
                  ${item.amountUsd.toFixed(2)}
                </Text>
              </View>

              {item.isHarvestPeak && (
                <View style={styles.peakRow}>
                  <MaterialCommunityIcons name="sprout" size={14} color={colors.gold} />
                  <Text
                    style={[
                      styles.peakText,
                      { color: colors.gold, fontSize: Math.round(12 * scale) },
                    ]}
                  >
                    {harvestPeakLabel}
                  </Text>
                </View>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  rail: {
    width: 18,
    alignItems: 'center',
  },
  node: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    marginTop: 14,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
    marginBottom: -14,
  },
  itemContent: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthText: {
    fontFamily: FONTS.bodySemiBold,
  },
  amountText: {
    fontFamily: FONTS.displayBold,
    fontVariant: ['tabular-nums'],
  },
  peakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  peakText: {
    fontFamily: FONTS.bodyMedium,
  },
});
