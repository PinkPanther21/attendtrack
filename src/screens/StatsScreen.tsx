import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Surface, Text, useTheme } from 'react-native-paper';
import { BarChart, PieChart, type barDataItem, type pieDataItem } from 'react-native-gifted-charts';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useSubjectSummaries } from '../hooks/useSubjectSummaries';
import type { AppTheme } from '../theme';
import { OfflineBanner } from '../components/OfflineBanner';
import { ErrorBanner } from '../components/ErrorBanner';
import { EmptyState } from '../components/EmptyState';
import { ZoneChip } from '../components/ZoneChip';

const truncateLabel = (name: string, maxLen = 9): string => {
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1)}…`;
};

export const StatsScreen: React.FC = () => {
  const theme = useTheme<AppTheme>();
  const { width } = useWindowDimensions();
  const { loading, error, clearError, retrySync } = useData();
  const { settings } = useSettings();
  const { summaries, overall } = useSubjectSummaries();

  const rankedSummaries = useMemo(() => {
    return [...summaries].sort((a, b) => {
      if (a.held === 0 && b.held === 0) return a.subject.name.localeCompare(b.subject.name);
      if (a.held === 0) return 1;
      if (b.held === 0) return -1;
      return a.percentage - b.percentage;
    });
  }, [summaries]);

  const barData: barDataItem[] = useMemo(() => {
    return summaries.map((s) => {
      const zoneColor = theme.custom.zones[s.zone].accent;
      const pct = Math.round(s.percentage);
      return {
        value: pct,
        label: truncateLabel(s.subject.name),
        frontColor: zoneColor,
        topLabelComponent: () => (
          <View style={styles.barTopLabel}>
            <Text
              variant="labelSmall"
              style={{
                color: theme.custom.chartLabel,
                fontWeight: '700',
                fontSize: 10,
              }}
            >
              {s.held === 0 ? '—' : `${pct}%`}
            </Text>
            <Text
              variant="labelSmall"
              style={{
                color: theme.colors.onSurfaceVariant,
                fontSize: 9,
              }}
            >
              req {s.subject.requiredPercentage}%
            </Text>
          </View>
        ),
      };
    });
  }, [summaries, theme]);

  const pieData: pieDataItem[] = useMemo(() => {
    const items: pieDataItem[] = [];
    if (overall.totalPresent > 0) {
      items.push({
        value: overall.totalPresent,
        color: theme.custom.statuses.PRESENT.color,
        text: String(overall.totalPresent),
      });
    }
    if (overall.totalAbsent > 0) {
      items.push({
        value: overall.totalAbsent,
        color: theme.custom.statuses.ABSENT.color,
        text: String(overall.totalAbsent),
      });
    }
    if (overall.totalLeave > 0) {
      items.push({
        value: overall.totalLeave,
        color: theme.custom.statuses.LEAVE.color,
        text: String(overall.totalLeave),
      });
    }
    return items;
  }, [overall, theme]);

  const hasAnyHeld = overall.totalHeld > 0;
  const chartContainerWidth = Math.min(width - 64, 620);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <ErrorBanner message={error} onRetry={retrySync} onDismiss={clearError} />

      {loading && summaries.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : summaries.length === 0 || !hasAnyHeld ? (
        <ScrollView contentContainerStyle={styles.emptyWrap}>
          <EmptyState
            icon="chart-bar"
            title="No statistics yet"
            description="Once you record attendance for at least one class, charts and subject rankings will appear here."
          />
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text variant="headlineSmall" style={[styles.pageTitle, { color: theme.colors.onSurface }]}>
            Statistics
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 14 }}>
            Performance overview across all {summaries.length} subjects
          </Text>

          <Surface
            elevation={0}
            style={[
              styles.card,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
                Subject Attendance (%)
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Dashed line: {settings.defaultRequiredPercentage}% target
              </Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.barWrap}>
                <BarChart
                  data={barData}
                  width={Math.max(chartContainerWidth, barData.length * 68)}
                  height={200}
                  barWidth={34}
                  spacing={28}
                  initialSpacing={18}
                  roundedTop
                  maxValue={100}
                  noOfSections={4}
                  stepValue={25}
                  yAxisThickness={1}
                  xAxisThickness={1}
                  yAxisColor={theme.custom.chartGrid}
                  xAxisColor={theme.custom.chartGrid}
                  rulesColor={theme.custom.chartGrid}
                  yAxisTextStyle={{ color: theme.custom.chartLabel, fontSize: 11 }}
                  xAxisLabelTextStyle={{
                    color: theme.custom.chartLabel,
                    fontSize: 11,
                    textAlign: 'center',
                  }}
                  showReferenceLine1
                  referenceLine1Position={settings.defaultRequiredPercentage}
                  referenceLine1Config={{
                    color: theme.colors.primary,
                    dashWidth: 6,
                    dashGap: 4,
                    thickness: 1.5,
                  }}
                  isAnimated
                />
              </View>
            </ScrollView>
          </Surface>

          <Surface
            elevation={0}
            style={[
              styles.card,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface, marginBottom: 14 }}>
              Overall Class Breakdown
            </Text>

            <View style={styles.pieSection}>
              <PieChart
                donut
                data={pieData}
                radius={78}
                innerRadius={52}
                innerCircleColor={theme.custom.surfaceElevated}
                centerLabelComponent={() => (
                  <View style={styles.pieCenter}>
                    <Text variant="titleLarge" style={{ fontWeight: '800', color: theme.colors.onSurface }}>
                      {overall.percentage.toFixed(0)}%
                    </Text>
                    <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      Attended
                    </Text>
                  </View>
                )}
              />

              <View style={styles.pieLegend}>
                {[
                  {
                    label: 'Present',
                    count: overall.totalPresent,
                    color: theme.custom.statuses.PRESENT.color,
                  },
                  {
                    label: 'Absent',
                    count: overall.totalAbsent,
                    color: theme.custom.statuses.ABSENT.color,
                  },
                  {
                    label: 'Leave',
                    count: overall.totalLeave,
                    color: theme.custom.statuses.LEAVE.color,
                  },
                ].map((item) => (
                  <View key={item.label} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, flex: 1 }}>
                      {item.label}
                    </Text>
                    <Text variant="titleSmall" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
                      {item.count}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </Surface>

          <Surface
            elevation={0}
            style={[
              styles.card,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface, marginBottom: 12 }}>
              Subject Ranking (Lowest to Highest)
            </Text>

            <View style={styles.rankList}>
              {rankedSummaries.map((item, idx) => {
                const zoneAccent = theme.custom.zones[item.zone].accent;
                return (
                  <View
                    key={item.subject.id}
                    style={[
                      styles.rankRow,
                      idx < rankedSummaries.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: theme.custom.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.rankLeft}>
                      <Text
                        variant="labelLarge"
                        style={{ width: 24, color: theme.colors.onSurfaceVariant, fontWeight: '700' }}
                      >
                        #{idx + 1}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text
                          variant="bodyLarge"
                          numberOfLines={1}
                          style={{ fontWeight: '700', color: theme.colors.onSurface }}
                        >
                          {item.subject.name}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          {item.attended}/{item.held} · Target {item.subject.requiredPercentage}%
                        </Text>
                      </View>
                    </View>
                    <View style={styles.rankRight}>
                      <Text variant="titleMedium" style={{ fontWeight: '800', color: zoneAccent }}>
                        {item.held === 0 ? '—' : `${item.percentage.toFixed(1)}%`}
                      </Text>
                      <ZoneChip zone={item.zone} compact />
                    </View>
                  </View>
                );
              })}
            </View>
          </Surface>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontWeight: '800',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  barWrap: {
    paddingTop: 24,
    paddingRight: 16,
  },
  barTopLabel: {
    alignItems: 'center',
    marginBottom: 4,
    width: 56,
  },
  pieSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 20,
  },
  pieCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieLegend: {
    flex: 1,
    minWidth: 150,
    gap: 12,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  rankList: {
    gap: 4,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  rankLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rankRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
});
