"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { Save, User, Key, Moon, Sun, Monitor } from "lucide-react";
import { useState, useEffect } from "react";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [apiKey, setApiKey] = useState("");
  const [aiModel, setAiModel] = useState("claude-sonnet-4");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedKey = localStorage.getItem("finflow_api_key") || "";
    setApiKey(savedKey);
  }, []);

  const handleSave = () => {
    localStorage.setItem("finflow_api_key", apiKey);
    toast.success("Settings saved successfully");
  };

  if (!mounted) return null;

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-3xl w-full mx-auto space-y-6">
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your FinFlow AI preferences and API keys.</p>
        </div>

        <Card className="shadow-sm border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center"><User className="mr-2 h-5 w-5 text-indigo-500" /> Account Profile</CardTitle>
            <CardDescription>Update your basic information.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input defaultValue="Admin User" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input defaultValue="admin@finflow-ai.local" disabled />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center"><Key className="mr-2 h-5 w-5 text-amber-500" /> API Configuration</CardTitle>
            <CardDescription>Configure your connection to the backend and AI models.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Backend API Key (Bearer Token)</Label>
              <Input 
                type="password" 
                placeholder="Enter your API key..." 
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Stored locally in your browser. Sent with every request to the backend.</p>
            </div>
            
            <div className="space-y-2 pt-2">
              <Label>Preferred AI Model</Label>
              <Select value={aiModel} onValueChange={setAiModel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="claude-sonnet-4">Claude 3.5 Sonnet (Recommended)</SelectItem>
                  <SelectItem value="claude-opus">Claude 3 Opus</SelectItem>
                  <SelectItem value="claude-haiku">Claude 3 Haiku</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
          <CardFooter className="border-t pt-4 bg-slate-50/50 dark:bg-slate-900/50">
            <Button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700">
              <Save className="mr-2 h-4 w-4" /> Save Configuration
            </Button>
          </CardFooter>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center"><Monitor className="mr-2 h-5 w-5 text-emerald-500" /> Appearance</CardTitle>
            <CardDescription>Customize how FinFlow AI looks on your device.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Button 
                variant={theme === "light" ? "default" : "outline"}
                className={theme === "light" ? "bg-slate-900" : ""}
                onClick={() => setTheme("light")}
              >
                <Sun className="mr-2 h-4 w-4" /> Light
              </Button>
              <Button 
                variant={theme === "dark" ? "default" : "outline"} 
                className={theme === "dark" ? "bg-indigo-600" : ""}
                onClick={() => setTheme("dark")}
              >
                <Moon className="mr-2 h-4 w-4" /> Dark
              </Button>
              <Button 
                variant={theme === "system" ? "default" : "outline"} 
                onClick={() => setTheme("system")}
              >
                <Monitor className="mr-2 h-4 w-4" /> System
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
