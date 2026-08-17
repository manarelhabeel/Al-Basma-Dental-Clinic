<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Appointment;
use App\Models\User;

class AppointmentController extends Controller
{
    public function index(Request $request){
        $user = $request->user();

        if($user->role == 'admin'){
            return Appointment::with(['patient','doctor'])->get();
        }

        if($user->role == 'doctor'){
            return Appointment::with('patient')
                ->where('doctor_id',$user->id)->get();
        }

        return Appointment::with('doctor')
            ->where('patient_id',$user->id)->get();
    }

    public function store(Request $request){
        $request->validate([
            'doctor_id'=>'required|exists:users,id',
            'date'=>'required|date',
            'time'=>'required'
        ]);

        $doctor = User::find($request->doctor_id);
        if($doctor->role !== 'doctor'){
            return response()->json(['message'=>'Not a doctor'],422);
        }

        $exists = Appointment::where('doctor_id',$request->doctor_id)
            ->where('date',$request->date)
            ->where('time',$request->time)
            ->exists();

        if($exists){
            return response()->json(['message'=>'Time already booked'],422);
        }

        $appt = Appointment::create([
            'patient_id'=>$request->user()->id,
            'doctor_id'=>$request->doctor_id,
            'date'=>$request->date,
            'time'=>$request->time,
            'reason'=>$request->reason
        ]);

        return response()->json($appt,201);
    }

    public function updateStatus($id, Request $request){
        $request->validate([
            'status'=>'required|in:pending,approved,rejected,cancelled'
        ]);

        $appt = Appointment::findOrFail($id);
        $user = $request->user();

        if($user->role=='doctor' && $appt->doctor_id != $user->id){
            return response()->json(['message'=>'Forbidden'],403);
        }

        if($user->role=='patient'){
            if($appt->patient_id != $user->id) return response()->json(['message'=>'Forbidden'],403);
            if($request->status != 'cancelled') return response()->json(['message'=>'Patients can only cancel'],403);
        }

        $appt->status = $request->status;
        $appt->save();

        return $appt;
    }

    public function destroy(Request $request,$id){
        $appt = Appointment::findOrFail($id);
        $user = $request->user();

        if($user->role=='admin' || $user->id==$appt->patient_id){
            $appt->delete();
            return response()->json(['message'=>'Deleted']);
        }

        return response()->json(['message'=>'Forbidden'],403);
    }

    public function doctors(){
        return User::where('role','doctor')->get();
    }
}

