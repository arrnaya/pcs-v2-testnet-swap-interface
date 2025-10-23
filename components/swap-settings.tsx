"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Settings } from "lucide-react"

interface SwapSettingsProps {
  slippage: number
  onSlippageChange: (slippage: number) => void
  deadline: number
  onDeadlineChange: (deadline: number) => void
}

export function SwapSettings({ slippage, onSlippageChange, deadline, onDeadlineChange }: SwapSettingsProps) {
  const [open, setOpen] = useState(false)
  const [customSlippage, setCustomSlippage] = useState(slippage.toString())
  const [customDeadline, setCustomDeadline] = useState(deadline.toString())

  const presetSlippages = [0.1, 0.5, 1.0]

  const handleSlippageChange = (value: number) => {
    onSlippageChange(value)
    setCustomSlippage(value.toString())
  }

  const handleCustomSlippageChange = (value: string) => {
    setCustomSlippage(value)
    const numValue = Number.parseFloat(value)
    if (!Number.isNaN(numValue) && numValue > 0 && numValue <= 50) {
      onSlippageChange(numValue)
    }
  }

  const handleDeadlineChange = (value: string) => {
    setCustomDeadline(value)
    const numValue = Number.parseInt(value)
    if (!Number.isNaN(numValue) && numValue > 0) {
      onDeadlineChange(numValue)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transaction Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="space-y-3">
            <Label>Slippage Tolerance</Label>
            <div className="flex gap-2">
              {presetSlippages.map((preset) => (
                <Button
                  key={preset}
                  variant={slippage === preset ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleSlippageChange(preset)}
                  className="flex-1"
                >
                  {preset}%
                </Button>
              ))}
              <div className="flex items-center gap-1 flex-1">
                <Input
                  type="number"
                  placeholder="Custom"
                  value={customSlippage}
                  onChange={(e) => handleCustomSlippageChange(e.target.value)}
                  className="h-9"
                />
                <span className="text-sm text-muted-foreground">%</span>
              </div>
            </div>
            {slippage > 5 && (
              <p className="text-sm text-yellow-600">
                Warning: High slippage tolerance may result in unfavorable trades
              </p>
            )}
          </div>

          <div className="space-y-3">
            <Label>Transaction Deadline</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={customDeadline}
                onChange={(e) => handleDeadlineChange(e.target.value)}
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground">minutes</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
