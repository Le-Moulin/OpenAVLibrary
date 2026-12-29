#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { createMcpHandler, parseError } from './server.mjs'

async function readCatalogFile(name, optional = false) {
  const path = new URL('../site/data/' + name + '.json', import.meta.url)
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (optional && error.code === 'ENOENT') return []
    throw new Error('Cannot load ' + name + '.json: ' + error.message, { cause: error })
  }
}

async function serve() {
  const [hardware, optics, accessories, systems, inventory, pjlink] = await Promise.all([
    readCatalogFile('hardware'), readCatalogFile('optics'), readCatalogFile('accessories', true), readCatalogFile('systems', true), readCatalogFile('projector-inventory', true), readCatalogFile('pjlink', true)
  ])
  const handle = createMcpHandler({ hardware, optics, accessories, systems, inventory, pjlink })
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
  for await (const line of input) {
    if (!line.trim()) continue
    let response, request
    try {
      request = JSON.parse(line)
    } catch {
      response = parseError()
    }
    if (response === undefined) response = handle(request)
    if (response !== undefined && !process.stdout.write(JSON.stringify(response) + '\n')) {
      await once(process.stdout, 'drain')
    }
  }
}

try {
  await serve()
} catch (error) {
  if (error.code !== 'EPIPE') {
    console.error('OpenAVLibrary MCP: ' + error.message)
    process.exitCode = 1
  }
}
