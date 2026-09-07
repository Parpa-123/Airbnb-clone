from rest_framework import serializers

from drf_spectacular.utils import extend_schema_field

from .models import Review
from bookings.models import Bookings
from users.serializers import UserSerializer

class ReviewSerializer(serializers.ModelSerializer):
    avg_rating = serializers.SerializerMethodField()
    listing = serializers.PrimaryKeyRelatedField(read_only=True)
    user = UserSerializer(read_only=True)
    @extend_schema_field(serializers.FloatField)

    def get_avg_rating(self,obj):

        return obj.get_avg_rating()

    class Meta:

        model = Review

        fields = '__all__'

        read_only_fields = ('listing', 'user', 'created_at', 'updated_at', )

        extra_kwargs = {

            'avg_rating': {'read_only': True}

        }

    def validate(self, attrs):
        user = self.context['request'].user
        view = self.context.get('view')
        title_slug = view.kwargs.get('title_slug') if view else None

        if not title_slug:
            raise serializers.ValidationError("Listing slug is required to post a review.")

        from bookings.models import Bookings
        from datetime import date

        has_valid_booking = Bookings.objects.filter(
            guest=user,
            listing__title_slug=title_slug,
            status=Bookings.STATUS_CONFIRMED,
            end_date__lte=date.today()
        ).exists()

        if not has_valid_booking:
            raise serializers.ValidationError("You can only review listings you have completed a stay at.")

        existing_review = Review.objects.filter(
            user=user,
            listing__title_slug=title_slug
        ).exists()

        if existing_review:
            raise serializers.ValidationError("You have already reviewed this listing.")

        return attrs
