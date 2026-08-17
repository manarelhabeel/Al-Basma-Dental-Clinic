<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();
User::create([
    'name'=>'Admin',
    'phone'=>'1111',
    'email'=>'admin@example.com',
    'password'=>bcrypt('password'),
    'role'=>'admin'
]);

User::create([
    'name'=>'Dr. Ahmed',
    'phone'=>'2222',
    'email'=>'ahmed@example.com',
    'password'=>bcrypt('password'),
    'role'=>'doctor'
]);

User::create([
    'name'=>'Patient Demo',
    'phone'=>'4444',
    'email'=>'patient@example.com',
    'password'=>bcrypt('password'),
    'role'=>'patient'
]);
    }
}
