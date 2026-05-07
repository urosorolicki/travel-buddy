import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { colors, type, space, radius } from '../theme'

type Props = {
  label: string
  value: string          // ISO date string YYYY-MM-DD or ''
  onChange: (iso: string) => void
  minimumDate?: Date
  maximumDate?: Date
  placeholder?: string
}

function parseIso(iso: string): Date | undefined {
  if (!iso) return undefined
  const d = new Date(iso + 'T00:00:00')
  return isNaN(d.getTime()) ? undefined : d
}

function toIso(date: Date): string {
  return date.toISOString().split('T')[0]
}

function formatDisplay(iso: string): string {
  if (!iso) return ''
  const d = parseIso(iso)
  if (!d) return iso
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function DatePickerField({ label, value, onChange, minimumDate, maximumDate, placeholder = 'Select date' }: Props) {
  const [show, setShow] = useState(false)
  const selected = parseIso(value) ?? new Date()

  function handleChange(_event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') setShow(false)
    if (date) onChange(toIso(date))
  }

  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TouchableOpacity style={s.field} onPress={() => setShow(true)} activeOpacity={0.75}>
        <Text style={[s.value, !value && s.placeholder]}>
          {value ? formatDisplay(value) : placeholder}
        </Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={selected}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  label: { ...type.label, color: colors.stone, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: space.xs },
  field: {
    height: 52, backgroundColor: colors.white, borderRadius: radius.md,
    paddingHorizontal: space.lg, justifyContent: 'center',
    borderWidth: 1, borderColor: colors.creamDeep,
  },
  value: { ...type.body, color: colors.ink },
  placeholder: { color: colors.stoneSoft },
})
