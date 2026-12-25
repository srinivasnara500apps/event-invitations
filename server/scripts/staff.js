import { loadEnvFile, readConfig } from '../config.js'
import { connectToDatabase, describeConnectionError } from '../db.js'
import { checkPasswordStrength, hashPassword } from '../lib/password.js'
import { email as emailRule, sanitize, text } from '../lib/schema.js'
import { createStaffRepository, STAFF_ROLES } from '../repositories/staffRepository.js'

const USAGE = `Manage staff accounts for the admin panel.

  npm run staff -- create --email you@example.com --name "Your Name" [--role admin|editor]
  npm run staff -- set-password --email you@example.com
  npm run staff -- disable --email you@example.com
  npm run staff -- enable --email you@example.com
  npm run staff -- list

The first account is an admin unless --role says otherwise; later accounts default to editor.
Admins can also delete weddings. Passwords are asked for without showing them on screen
(when input is piped, the first line is used). Changing a password or disabling an account
signs that person out everywhere.`

function parseArgs(argv) {
  const [command, ...rest] = argv
  const options = {}
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i]
    if (!flag.startsWith('--')) throw new Error(`Unexpected argument "${flag}".`)
    const value = rest[i + 1]
    if (value === undefined || value.startsWith('--')) throw new Error(`${flag} needs a value.`)
    options[flag.slice(2)] = value
    i += 1
  }
  return { command, options }
}

let pipedLines = null
async function readPipedLine() {
  if (!pipedLines) {
    let input = ''
    for await (const chunk of process.stdin) input += chunk
    pipedLines = input.split(/\r?\n/)
  }
  return pipedLines.shift() ?? ''
}

/** Reads a line from the terminal without echoing it. */
function promptHidden(question) {
  const { stdin, stdout } = process
  stdout.write(question)
  stdin.setRawMode(true)
  stdin.setEncoding('utf8')
  stdin.resume()
  return new Promise((resolve, reject) => {
    let value = ''
    const finish = (callback) => {
      stdin.off('data', onData)
      stdin.setRawMode(false)
      stdin.pause()
      stdout.write('\n')
      callback()
    }
    function onData(chunk) {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') return finish(() => resolve(value))
        if (char === '\u0003') return finish(() => reject(new Error('Cancelled.')))
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1)
        else value += char
      }
    }
    stdin.on('data', onData)
  })
}

async function askNewPassword() {
  if (!process.stdin.isTTY) {
    const password = await readPipedLine()
    const problem = checkPasswordStrength(password)
    if (problem) throw new Error(`Password not accepted: ${problem}`)
    return password
  }
  for (;;) {
    const password = await promptHidden('New password: ')
    const problem = checkPasswordStrength(password)
    if (problem) {
      console.log(`  ${problem}`)
      continue
    }
    if ((await promptHidden('Repeat the password: ')) === password) return password
    console.log('  The passwords did not match. Try again.')
  }
}

function requireEmail(options) {
  const { value, errors } = sanitize(emailRule({ required: true }), options.email)
  if (errors.length) throw new Error(`--email: ${errors[0].message}`)
  return value.toLowerCase()
}

async function findOrFail(staff, email) {
  const member = await staff.findByEmail(email)
  if (!member) throw new Error(`No staff account exists for ${email}.`)
  return member
}

async function run(command, options, staff) {
  switch (command) {
    case 'create': {
      const email = requireEmail(options)
      const { value: name, errors } = sanitize(text({ max: 80, required: true }), options.name)
      if (errors.length) throw new Error('--name is required, e.g. --name "Lakshmi Rao".')
      const isFirst = (await staff.list()).length === 0
      const role = options.role ?? (isFirst ? 'admin' : 'editor')
      if (!STAFF_ROLES.includes(role)) throw new Error(`--role must be ${STAFF_ROLES.join(' or ')}.`)
      if (await staff.findByEmail(email)) throw new Error(`An account for ${email} already exists. Use set-password to change its password.`)

      const passwordHash = await hashPassword(await askNewPassword())
      await staff.create({ email, name, role, passwordHash })
      console.log(`Created ${role} account for ${name} <${email}>. Sign in at /admin.`)
      return
    }
    case 'set-password': {
      const member = await findOrFail(staff, requireEmail(options))
      await staff.setPassword(member.id, await hashPassword(await askNewPassword()))
      console.log(`Password changed for ${member.email}. Their existing sessions were signed out.`)
      return
    }
    case 'disable':
    case 'enable': {
      const member = await findOrFail(staff, requireEmail(options))
      await staff.setActive(member.id, command === 'enable')
      console.log(`${member.email} is now ${command === 'enable' ? 'enabled' : 'disabled and signed out'}.`)
      return
    }
    case 'list': {
      const members = await staff.list()
      if (!members.length) {
        console.log('No staff accounts yet. Create the first one with: npm run staff -- create --email … --name "…"')
        return
      }
      for (const m of members) {
        const lastLogin = m.lastLoginAt ? m.lastLoginAt.toISOString().slice(0, 16).replace('T', ' ') : 'never'
        console.log(`${m.active ? 'active  ' : 'disabled'}  ${m.role.padEnd(6)}  ${m.email}  (${m.name}, last sign-in: ${lastLogin})`)
      }
      return
    }
    default:
      console.log(USAGE)
      if (command && command !== 'help') process.exitCode = 1
  }
}

async function main() {
  const { command, options } = parseArgs(process.argv.slice(2))
  if (!command || command === 'help' || !['create', 'set-password', 'disable', 'enable', 'list'].includes(command)) {
    return run(command, options, null)
  }

  loadEnvFile()
  const config = readConfig({ isProduction: false })
  const database = await connectToDatabase(config).catch((error) => {
    throw new Error(describeConnectionError(error, config.databaseUrl))
  })
  try {
    await run(command, options, createStaffRepository(database))
  } finally {
    await database.close()
  }
}

main().catch((error) => {
  console.error(`[staff] ${error.message}`)
  process.exit(1)
})
