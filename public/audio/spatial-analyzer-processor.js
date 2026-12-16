class SpatialAnalyzerProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.analysisEnabled = false
    this.smoothedPan = 0
    this.framesSinceReport = 0
    this.port.onmessage = (event) => {
      this.analysisEnabled = Boolean(event.data?.enabled)
    }
  }

  process(inputs, outputs) {
    const input = inputs[0]
    const output = outputs[0]
    if (!input?.length || !output?.length) return true

    const frameCount = input[0]?.length ?? 0
    let leftEnergy = 0
    let rightEnergy = 0
    const hasStereoInput = input.length > 1

    for (let channelIndex = 0; channelIndex < output.length; channelIndex += 1) {
      const sourceChannel = input[channelIndex] ?? input[0]
      const targetChannel = output[channelIndex]
      if (sourceChannel && targetChannel) targetChannel.set(sourceChannel)
    }

    if (!this.analysisEnabled || !frameCount) return true

    const left = input[0]
    const right = input[1] ?? left
    for (let frame = 0; frame < frameCount; frame += 1) {
      leftEnergy += left[frame] * left[frame]
      rightEnergy += right[frame] * right[frame]
    }

    const leftLevel = Math.sqrt(leftEnergy / frameCount)
    const rightLevel = Math.sqrt(rightEnergy / frameCount)
    const totalLevel = leftLevel + rightLevel
    const measuredPan = hasStereoInput && totalLevel > 0.0001
      ? Math.max(-1, Math.min(1, (rightLevel - leftLevel) / totalLevel))
      : 0
    this.smoothedPan += (measuredPan - this.smoothedPan) * 0.08
    this.framesSinceReport += frameCount

    if (this.framesSinceReport >= sampleRate / 12) {
      this.port.postMessage({
        type: "spatial-analysis",
        pan: this.smoothedPan,
        stereo: hasStereoInput,
      })
      this.framesSinceReport = 0
    }

    return true
  }
}

registerProcessor("spatial-analyzer", SpatialAnalyzerProcessor)
