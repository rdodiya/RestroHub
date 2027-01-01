import { useState } from 'react';
import { Camera, MapPin, Mail, Phone, Calendar, Edit2, Loader2, Check } from 'lucide-react';

const ProfileHeader = ({ profile, onEditAvatar }) => {
  return (
    <div className="bento-card overflow-hidden">
      {/* Cover Banner */}
      <div className="relative h-28 bg-rail sm:h-36 lg:h-40">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 30%, rgb(var(--ui-turq)) 0%, transparent 45%), radial-gradient(circle at 20% 80%, rgb(var(--ui-accent)) 0%, transparent 50%)',
          }}
        />
      </div>

      {/* Profile Info Bar */}
      <div className="relative px-4 pb-6 pt-0 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center sm:flex-row sm:items-end sm:gap-5">
          {/* Avatar */}
          <div className="relative -mt-12 sm:-mt-14 lg:-mt-16">
            <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-raised bg-surface-2 shadow-card sm:h-28 sm:w-28 lg:h-32 lg:w-32">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-accent text-white">
                  <span className="font-display text-3xl sm:text-4xl">
                    {profile.name?.charAt(0) || 'A'}
                  </span>
                </div>
              )}
            </div>

            {/* Camera Button */}
            <button
              onClick={onEditAvatar}
              aria-label="Update profile photo"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-raised bg-rail text-turq shadow-card btn-press hover:bg-rail-2 sm:h-9 sm:w-9"
            >
              <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>

          {/* Name + Meta */}
          <div className="mt-3 text-center sm:mt-0 sm:flex-1 sm:pb-1 sm:text-left">
            <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">
              {profile.name}
            </h1>
            <p className="text-sm text-fg-3">{profile.role}</p>

            {/* Quick Info Tags */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              {(profile.location || profile.city) && (
                <span className="inline-flex items-center gap-1 text-xs text-fg-3">
                  <MapPin className="h-3 w-3" />
                  {profile.location ||
                    `${profile.city}${profile.state ? ', ' + profile.state : ''}`}
                </span>
              )}
              {profile.email && (
                <span className="inline-flex items-center gap-1 text-xs text-fg-3">
                  <Mail className="h-3 w-3" />
                  {profile.email}
                </span>
              )}
              {profile.joinedDate && (
                <span className="inline-flex items-center gap-1 text-xs text-fg-3">
                  <Calendar className="h-3 w-3" />
                  Joined {profile.joinedDate}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeader;
