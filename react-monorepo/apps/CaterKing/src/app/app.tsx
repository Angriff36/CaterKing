import { useState } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Badge, Alert, AlertDescription, AlertTitle } from '@react-monorepo/ui';

export function App() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            NX Monorepo + Shadcn/UI Demo
          </h1>
        </div>

        {/* Alert Section */}
        <Alert className="border-green-200 bg-green-50">
          <AlertTitle className="text-green-800">Setup Complete!</AlertTitle>
          <AlertDescription className="text-green-700">
            NX monorepo with Tailwind CSS and shadcn/ui is working perfectly.
          </AlertDescription>
        </Alert>

        {/* Cards Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Button Demo Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Button Variants
              </CardTitle>
              <CardDescription>
                Different button styles and states
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button variant="default">Default</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
              </div>
            </CardContent>
          </Card>

          {/* Interactive Counter Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle>Interactive State</CardTitle>
              <CardDescription>
                React state management example
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center p-4 bg-slate-100 rounded-lg">
                <span className="text-4xl font-bold text-slate-700">{count}</span>
              </div>
              <div className="flex gap-2 justify-center">
                <Button onClick={() => setCount(c => c - 1)} variant="outline">-</Button>
                <Button onClick={() => setCount(c => c + 1)}>+</Button>
              </div>
            </CardContent>
          </Card>

          {/* Form Input Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle>Form Elements</CardTitle>
              <CardDescription>
                Input and Label components
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Enter your name</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              {name && (
                <Badge variant="secondary" className="mt-2">
                  Hello, {name}!
                </Badge>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default App;
