#!/usr/bin/env node
import fs from 'fs'
import path from 'path'

const rootDir = process.cwd()
const localeDir = path.join(rootDir, 'public', 'locale')

if (!fs.existsSync(localeDir)) {
  console.error(`Locale directory not found: ${localeDir}`)
  process.exit(1)
}

const enPath = path.join(localeDir, 'en.json')
if (!fs.existsSync(enPath)) {
  console.error('Base English locale (en.json) is missing.')
  process.exit(1)
}

const enKeys = Object.keys(JSON.parse(fs.readFileSync(enPath, 'utf-8')))
const files = fs.readdirSync(localeDir).filter(f => f.endsWith('.json'))

// Allowed locales with known incomplete sets or exceptions
const EXCEPTIONS = new Set(['aa.json', 'ab.json', 'ae.json', 'af.json', 'ak.json'])

let hasErrors = false

for (const file of files) {
  if (file === 'en.json') continue
  if (EXCEPTIONS.has(file)) {
    console.log(`Skipping ${file} (allowed exception)`)
    continue
  }

  const filePath = path.join(localeDir, file)
  let dict
  try {
    dict = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  } catch (err) {
    console.error(`Malformed JSON in locale file ${file}:`, err.message)
    hasErrors = true
    continue
  }

  const keys = Object.keys(dict)
  const missing = enKeys.filter(k => !(k in dict))

  if (missing.length > 0) {
    console.error(`Locale ${file} is missing ${missing.length} keys (e.g., ${missing.slice(0, 3).join(', ')})`)
    hasErrors = true
  }
}

if (hasErrors) {
  console.error('\nTranslation verification failed: Some supported locales are incomplete or malformed.')
  process.exit(1)
}

console.log('All supported locales verified successfully.')
