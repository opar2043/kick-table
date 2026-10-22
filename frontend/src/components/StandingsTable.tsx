import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Crown, Sparkles, Trophy } from 'lucide-react-native';
import { TeamAvatar } from './TeamAvatar';
import { ChampionBadge } from './ChampionBadge';

export interface StandingsRow {
  pos: number;
  id: string;
  name: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form: Array<'W' | 'D' | 'L'>;
}

interface StandingsTableProps {
  table: StandingsRow[];
  isComplete: boolean;
  topStatus: 'Champion' | 'Leader';
  topTeam: StandingsRow | null;
}

export function StandingsTable({
  table,
  isComplete,
  topStatus,
  topTeam
}: StandingsTableProps) {
  return (
    <View style={styles.container}>
      {/* Champion Celebration Card if Tournament Group is Complete */}
      {isComplete && topTeam && (
        <View style={styles.celebrationCard}>
          <View style={styles.celebrationIconRow}>
            <View style={styles.trophyCircle}>
              <Trophy size={28} color="#B45309" strokeWidth={2.5} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.badgeRow}>
                <ChampionBadge status="Champion" size="md" />
              </View>
              <Text style={styles.championTitle}>{topTeam.name}</Text>
              <Text style={styles.championSubtext}>
                Tournament Winner • {topTeam.pts} Points ({topTeam.w}W - {topTeam.d}D - {topTeam.l}L)
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Standings Table Card */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            {/* Header Row */}
            <View style={styles.headerRow}>
              <Text style={[styles.headerCell, styles.posCol]}>#</Text>
              <Text style={[styles.headerCell, styles.teamCol]}>TEAM</Text>
              <Text style={[styles.headerCell, styles.statCol]}>P</Text>
              <Text style={[styles.headerCell, styles.statCol]}>W</Text>
              <Text style={[styles.headerCell, styles.statCol]}>D</Text>
              <Text style={[styles.headerCell, styles.statCol]}>L</Text>
              <Text style={[styles.headerCell, styles.statCol]}>GF</Text>
              <Text style={[styles.headerCell, styles.statCol]}>GA</Text>
              <Text style={[styles.headerCell, styles.statCol]}>GD</Text>
              <Text style={[styles.headerCell, styles.ptsCol]}>PTS</Text>
              <Text style={[styles.headerCell, styles.formCol]}>FORM</Text>
            </View>

            {/* Body Rows */}
            {table.map((row) => {
              const isFirst = row.pos === 1;
              return (
                <View
                  key={row.id}
                  style={[
                    styles.bodyRow,
                    isFirst && styles.firstPlaceRow
                  ]}
                >
                  {/* Position */}
                  <View style={[styles.cell, styles.posCol]}>
                    {isFirst ? (
                      <Crown size={14} color="#F59E0B" strokeWidth={2.5} />
                    ) : (
                      <Text style={styles.posText}>{row.pos}</Text>
                    )}
                  </View>

                  {/* Team with Avatar */}
                  <View style={[styles.cell, styles.teamCol, styles.teamCell]}>
                    <TeamAvatar name={row.name} size={26} />
                    <Text
                      style={[
                        styles.teamText,
                        isFirst && styles.firstPlaceTeamText
                      ]}
                      numberOfLines={1}
                    >
                      {row.name}
                    </Text>
                    {isFirst && (
                      <View style={{ marginLeft: 4 }}>
                        <ChampionBadge status={topStatus} size="sm" />
                      </View>
                    )}
                  </View>

                  {/* Stats */}
                  <Text style={[styles.cell, styles.statCol, styles.statText]}>{row.p}</Text>
                  <Text style={[styles.cell, styles.statCol, styles.statText]}>{row.w}</Text>
                  <Text style={[styles.cell, styles.statCol, styles.statText]}>{row.d}</Text>
                  <Text style={[styles.cell, styles.statCol, styles.statText]}>{row.l}</Text>
                  <Text style={[styles.cell, styles.statCol, styles.statText]}>{row.gf}</Text>
                  <Text style={[styles.cell, styles.statCol, styles.statText]}>{row.ga}</Text>
                  <Text
                    style={[
                      styles.cell,
                      styles.statCol,
                      styles.statText,
                      row.gd > 0 ? styles.posGd : row.gd < 0 ? styles.negGd : null
                    ]}
                  >
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </Text>
                  <Text style={[styles.cell, styles.ptsCol, styles.ptsText]}>{row.pts}</Text>

                  {/* Form Dots */}
                  <View style={[styles.cell, styles.formCol, styles.formDotsContainer]}>
                    {row.form.length === 0 ? (
                      <Text style={styles.emptyForm}>-</Text>
                    ) : (
                      row.form.map((res, i) => (
                        <View
                          key={i}
                          style={[
                            styles.formDot,
                            res === 'W'
                              ? styles.dotWin
                              : res === 'D'
                              ? styles.dotDraw
                              : styles.dotLoss
                          ]}
                        >
                          <Text style={styles.formDotText}>{res}</Text>
                        </View>
                      ))
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 20
  },
  celebrationCard: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#B45309',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3
  },
  celebrationIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  trophyCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F59E0B'
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 4
  },
  championTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#92400E'
  },
  championSubtext: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B45309',
    marginTop: 2
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5EDE8'
  },
  headerCell: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center'
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9'
  },
  firstPlaceRow: {
    backgroundColor: '#F0FDF4'
  },
  cell: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  posCol: {
    width: 32,
    textAlign: 'center',
    alignItems: 'center',
    justifyContent: 'center'
  },
  teamCol: {
    width: 170,
    paddingLeft: 4,
    textAlign: 'left'
  },
  teamCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'flex-start'
  },
  statCol: {
    width: 34,
    textAlign: 'center'
  },
  ptsCol: {
    width: 42,
    textAlign: 'center'
  },
  formCol: {
    width: 130,
    paddingRight: 10
  },
  posText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B'
  },
  teamText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    flexShrink: 1
  },
  firstPlaceTeamText: {
    fontWeight: '800',
    color: '#15803D'
  },
  statText: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center'
  },
  posGd: {
    color: '#16A34A',
    fontWeight: '700'
  },
  negGd: {
    color: '#DC2626'
  },
  ptsText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center'
  },
  formDotsContainer: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center'
  },
  emptyForm: {
    fontSize: 12,
    color: '#94A3B8'
  },
  formDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  dotWin: {
    backgroundColor: '#16A34A'
  },
  dotDraw: {
    backgroundColor: '#94A3B8'
  },
  dotLoss: {
    backgroundColor: '#DC2626'
  },
  formDotText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800'
  }
});
