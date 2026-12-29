// Port IDs are local to a model. Index is a socket number, never a coordinate.
export function expandPorts(device) {
  return device.ports.flatMap(port => Array.from({length:port.count}, (_, i) => ({
    ...port,
    group: port.id,
    id: port.count === 1 ? port.id : port.id + '-' + (i + 1),
    index: i + 1,
    label: port.count === 1 ? port.label : port.label + ' ' + (i + 1),
    count: 1
  })))
}

export function portCount(device) {
  return device.ports.reduce((sum, port) => sum + port.count, 0)
}

// One dedicated row per device, with no allowance for cooling or cable access.
export function rackUnits(devices) {
  let total = 0
  for (const {rackU} of devices) {
    if (!Number.isFinite(rackU) || rackU <= 0) return null
    total += rackU
  }
  return total
}
