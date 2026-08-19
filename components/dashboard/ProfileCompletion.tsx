'use client';

import React from 'react';

export function ProfileCompletion() {
  return (
    <div className="p-5 bg-card border rounded-xl shadow-sm space-y-3">
      <h3 className="font-semibold text-lg">Profile Completion</h3>
      <div className="w-full bg-secondary rounded-full h-2.5">
        <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: '85%' }}></div>
      </div>
      <p className="text-xs text-muted-foreground">85% completed - Add portfolio link to reach 100%</p>
    </div>
  );
}

export default ProfileCompletion;
