import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Plus, Minus, RotateCcw, Trash2 } from 'lucide-react-native';
import { TeamAvatar } from './TeamAvatar';
import { Button } from './Button';

interface ScoreStepperProps {
  homeTeamName: string;
  awayTeamName: string;
  initialHomeScore: number | null;
  initialAwayScore: number | null;
  onSave: (homeScore: number | null, awayScore: number | null) => void;
  onDeleteMatch?: () => void;
  saving?: boolean;
}

export function ScoreStepper({
  homeTeamName,
  awayTeamName,
  initialHomeScore,
  initialAwayScore,
  onSave,
  onDeleteMatch,
  saving = false
}: ScoreStepperProps) {
  const [homeScore, setHomeScore] = useState<number>(initialHomeScore ?? 0);
  const [awayScore, setAwayScore] = useState<number>(initialAwayScore ?? 0);
  const [isCleared, setIsCleared] = useState<boolean>(
    initialHomeScore === null && initialAwayScore === null
  );

  useEffect(() => {
    if (initialHomeScore === null && initialAwayScore === null) {
      setIsCleared(true);
      setHomeScore(0);
      setAwayScore(0);
    } else {
      setIsCleared(false);
      setHomeScore(initialHomeScore ?? 0);
      setAwayScore(initialAwayScore ?? 0);
    }
  }, [initialHomeScore, initialAwayScore]);

  const handleHomeChange = (delta: number) => {
    setIsCleared(false);
    setHomeScore(prev => Math.max(0, prev + delta));
  };

  const handleAwayChange = (delta: number) => {
    setIsCleared(false);
    setAwayScore(prev => Math.max(0, prev + delta));
  };

  const handleClear = () => {
    setIsCleared(true);
    setHomeScore(0);
    setAwayScore(0);
  };

  const handleSubmit = () => {
    if (isCleared) {
      onSave(null, null);
    } else {
      onSave(homeScore, awayScore);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.matchupRow}>
        {/* Home Team */}
        <View style={styles.teamColumn}>
          <TeamAvatar name={homeTeamName} size={48} />
          <Text style={styles.teamName} numberOfLines={2}>
            {homeTeamName}
          </Text>
          <View style={styles.stepperContainer}>
            <Pressable
              onPress={() => handleHomeChange(-1)}
              style={({ pressed }) => [
                styles.stepButton,
                pressed && styles.stepButtonPressed
              ]}
            >
              <Minus size={18} color="#0F172A" />
            </Pressable>
            <TextInput
              style={styles.scoreInput}
              keyboardType="number-pad"
              value={isCleared ? '-' : String(homeScore)}
              onChangeText={val => {
                const num = parseInt(val, 10);
                setIsCleared(false);
                setHomeScore(isNaN(num) ? 0 : Math.max(0, num));
              }}
              selectTextOnFocus
            />
            <Pressable
              onPress={() => handleHomeChange(1)}
              style={({ pressed }) => [
                styles.stepButton,
                pressed && styles.stepButtonPressed
              ]}
            >
              <Plus size={18} color="#0F172A" />
            </Pressable>
          </View>
        </View>

        <View style={styles.vsContainer}>
          <Text style={styles.vsText}>VS</Text>
        </View>

        {/* Away Team */}
        <View style={styles.teamColumn}>
          <TeamAvatar name={awayTeamName} size={48} />
          <Text style={styles.teamName} numberOfLines={2}>
            {awayTeamName}
          </Text>
          <View style={styles.stepperContainer}>
            <Pressable
              onPress={() => handleAwayChange(-1)}
              style={({ pressed }) => [
                styles.stepButton,
                pressed && styles.stepButtonPressed
              ]}
            >
              <Minus size={18} color="#0F172A" />
            </Pressable>
            <TextInput
              style={styles.scoreInput}
              keyboardType="number-pad"
              value={isCleared ? '-' : String(awayScore)}
              onChangeText={val => {
                const num = parseInt(val, 10);
                setIsCleared(false);
                setAwayScore(isNaN(num) ? 0 : Math.max(0, num));
              }}
              selectTextOnFocus
            />
            <Pressable
              onPress={() => handleAwayChange(1)}
              style={({ pressed }) => [
                styles.stepButton,
                pressed && styles.stepButtonPressed
              ]}
            >
              <Plus size={18} color="#0F172A" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <Button
          title={isCleared ? "Clear & Save Unplayed" : "Save Score"}
          onPress={handleSubmit}
          variant="primary"
          size="lg"
          loading={saving}
        />

        <View style={styles.secondaryActions}>
          <Pressable
            onPress={handleClear}
            style={({ pressed }) => [
              styles.textActionButton,
              pressed && { opacity: 0.7 }
            ]}
          >
            <RotateCcw size={16} color="#64748B" />
            <Text style={styles.textActionLabel}>Clear Score</Text>
          </Pressable>

          {onDeleteMatch && (
            <Pressable
              onPress={onDeleteMatch}
              style={({ pressed }) => [
                styles.textActionButton,
                pressed && { opacity: 0.7 }
              ]}
            >
              <Trash2 size={16} color="#DC2626" />
              <Text style={[styles.textActionLabel, { color: '#DC2626' }]}>
                Delete Match
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12
  },
  matchupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24
  },
  teamColumn: {
    flex: 1,
    alignItems: 'center'
  },
  teamName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
    height: 36
  },
  vsContainer: {
    paddingHorizontal: 8,
    alignItems: 'center'
  },
  vsText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#94A3B8'
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    borderColor: '#E5EDE8',
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 4
  },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  stepButtonPressed: {
    backgroundColor: '#DCFCE7'
  },
  scoreInput: {
    width: 44,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A'
  },
  actionsContainer: {
    gap: 16
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9'
  },
  textActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12
  },
  textActionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B'
  }
});
